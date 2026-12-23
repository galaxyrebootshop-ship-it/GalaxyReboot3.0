// functions/api/booking-payment.js
// Customer service booking tracker (Dual OTP display for customer + privacy-masked technician profile +
// supplemental part quotes + Razorpay online payments for Day 1 or Day 2 replacement).
import { getSessionUser, normalizePhone } from '../_lib/auth.js';
import { createAndSendNotification } from '../_lib/notifications.js';
import { isOwnerApiAuthorized } from '../_lib/owner-auth.js';
import { checkRateLimit, getClientIp } from '../_lib/rate-limit.js';
import { createRazorpayRemoteOrder, verifyRazorpaySignature } from '../_lib/razorpay.js';
import { ensureTechnicianTables, toPublicTechnicianCard } from '../_lib/technician-auth.js';

async function loadAuthorizedCustomerBooking(request, env, bookingCode, phoneInput) {
  await ensureTechnicianTables(env.DB);
  const code = String(bookingCode || '').trim().toUpperCase();
  if (!code) return { error: 'Enter your Booking ID (e.g. GRB-123456).', status: 400 };

  const booking = await env.DB.prepare('SELECT * FROM bookings WHERE booking_code = ?').bind(code).first();
  if (!booking) return { error: 'Service booking not found.', status: 404 };

  const isOwner = await isOwnerApiAuthorized(request, env);
  const sessionUser = !isOwner ? await getSessionUser(request, env) : null;
  const cleanPhone = normalizePhone(phoneInput);
  const bookingPhone = normalizePhone(booking.phone);

  const ownsBySession = Boolean(
    sessionUser && (Number(booking.user_id) === Number(sessionUser.id) || (bookingPhone && bookingPhone === sessionUser.phone))
  );
  const ownsByPhone = Boolean(cleanPhone && bookingPhone && cleanPhone === bookingPhone);

  if (!isOwner && !ownsBySession && !ownsByPhone) {
    return {
      error: 'Enter the 10-digit mobile number used when booking (or sign in) to view OTPs & technician details.',
      status: 401
    };
  }
  return { booking };
}

export async function onRequestGet({ request, env }) {
  try {
    const rl = await checkRateLimit(env.DB, `track_booking:${getClientIp(request)}`, 40, 15 * 60 * 1000);
    if (!rl.allowed) {
      return Response.json({ ok: false, error: `Too many requests. Try again in ${rl.retryAfterSec}s.` }, { status: 429 });
    }

    const url = new URL(request.url);
    const code = url.searchParams.get('booking_code') || '';
    const phone = url.searchParams.get('phone') || '';
    const auth = await loadAuthorizedCustomerBooking(request, env, code, phone);
    if (auth.error) {
      return Response.json({ ok: false, error: auth.error }, { status: auth.status });
    }

    const b = auth.booking;
    let technician = null;
    if (b.assigned_technician_id) {
      const techRow = await env.DB.prepare('SELECT * FROM technicians WHERE id = ?')
        .bind(b.assigned_technician_id)
        .first();
      technician = toPublicTechnicianCard(techRow);
    }

    const { results: quotes } = await env.DB.prepare(
      'SELECT * FROM booking_quotes WHERE booking_id = ? ORDER BY id DESC'
    )
      .bind(b.id)
      .all();

    return Response.json({
      ok: true,
      booking: {
        id: b.id,
        booking_code: b.booking_code,
        customer_name: b.customer_name,
        area: b.area,
        customer_pincode: b.customer_pincode || '',
        district: b.district || '',
        device_type: b.device_type,
        service_needed: b.service_needed,
        visit_mode: b.visit_mode,
        preferred_date: b.preferred_date || '',
        preferred_slot: b.preferred_slot || '',
        status: b.status,
        dispatch_status: b.dispatch_status || 'Unassigned',
        payment_mode: b.payment_mode || 'Online via Website',
        payment_status: b.payment_status || 'Pending',
        service_amount: Number(b.service_amount || 0),
        parts_amount: Number(b.parts_amount || 0),
        labor_amount: Number(b.labor_amount || 0),
        inspection_fee: Number(b.inspection_fee ?? 300),
        start_otp: b.start_otp || '',
        complete_otp: b.complete_otp || '',
        start_verified: Boolean(b.start_verified_at),
        start_verified_at: b.start_verified_at || '',
        completed_at: b.completed_at || '',
        created_at: b.created_at
      },
      technician,
      quotes: (quotes || []).map((q) => ({
        id: q.id,
        quote_code: q.quote_code,
        part_name: q.part_name,
        issue_note: q.issue_note || '',
        part_price: Number(q.part_price || 0),
        labor_price: Number(q.labor_price || 0),
        total_amount: Number(q.total_amount || 0),
        advance_paid: Number(q.advance_paid || 0),
        remaining_due: Math.max(0, Number(q.total_amount || 0) - Number(q.advance_paid || 0)),
        payment_mode: q.payment_mode,
        payment_status: q.payment_status,
        follow_up_date: q.follow_up_date || '',
        follow_up_start_otp: q.follow_up_start_otp || '',
        follow_up_complete_otp: q.follow_up_complete_otp || '',
        follow_up_started: Boolean(q.follow_up_started_at),
        status: q.status,
        created_at: q.created_at
      }))
    });
  } catch (err) {
    return Response.json({ ok: false, error: err.message || 'Could not load booking details.' }, { status: 500 });
  }
}

export async function onRequestPost({ request, env }) {
  try {
    const body = await request.json().catch(() => ({}));
    const action = String(body.action || '').trim();
    const auth = await loadAuthorizedCustomerBooking(request, env, body.booking_code, body.phone);
    if (auth.error) {
      return Response.json({ ok: false, error: auth.error }, { status: auth.status });
    }
    const b = auth.booking;

    if (action === 'approve_quote_cod') {
      const quoteId = Number(body.quote_id);
      const quote = await env.DB.prepare('SELECT * FROM booking_quotes WHERE id = ? AND booking_id = ?')
        .bind(quoteId, b.id)
        .first();
      if (!quote) return Response.json({ ok: false, error: 'Follow-up quote not found.' }, { status: 404 });

      await env.DB.prepare(
        "UPDATE booking_quotes SET status = 'Approved — Pay on Visit', payment_mode = 'Pay on Replacement Day' WHERE id = ?"
      )
        .bind(quote.id)
        .run();

      try {
        await createAndSendNotification(env, {
          audience: 'owner',
          orderCode: b.booking_code,
          category: 'quote_approved',
          title: `Part Quote Approved (${quote.quote_code}) • ${b.booking_code}`,
          body: `${b.customer_name} approved ${quote.part_name} (₹${quote.total_amount}) — Pay on Replacement Day.`,
          linkUrl: '/admin/?pane=bookings'
        });
        if (quote.technician_id) {
          await createAndSendNotification(env, {
            audience: 'technician',
            userId: quote.technician_id,
            orderCode: b.booking_code,
            category: 'quote_approved',
            title: `Customer Approved ${quote.part_name}`,
            body: `${b.customer_name} approved ${quote.quote_code} (₹${quote.total_amount}) for ${quote.follow_up_date || 'replacement visit'}.`,
            linkUrl: '/technician/'
          });
        }
      } catch {}

      return Response.json({ ok: true, status: 'Approved — Pay on Visit' });
    }

    if (action === 'decline_quote') {
      const quoteId = Number(body.quote_id);
      await env.DB.prepare("UPDATE booking_quotes SET status = 'Declined' WHERE id = ? AND booking_id = ?")
        .bind(quoteId, b.id)
        .run();
      return Response.json({ ok: true, status: 'Declined' });
    }

    if (action === 'create_quote_razorpay') {
      const quoteId = Number(body.quote_id);
      const quote = await env.DB.prepare('SELECT * FROM booking_quotes WHERE id = ? AND booking_id = ?')
        .bind(quoteId, b.id)
        .first();
      if (!quote) return Response.json({ ok: false, error: 'Quote not found.' }, { status: 404 });

      const remaining = Math.max(0, Number(quote.total_amount || 0) - Number(quote.advance_paid || 0));
      if (remaining <= 0) {
        return Response.json({ ok: false, error: 'This follow-up quote is already paid in full.' }, { status: 400 });
      }
      // Option: pay part price advance OR full remaining amount
      const payType = body.pay_type === 'part_advance' && Number(quote.part_price) > 0 ? 'part_advance' : 'full';
      const payableAmount =
        payType === 'part_advance' && Number(quote.advance_paid) === 0
          ? Number(quote.part_price)
          : remaining;

      const rzpOrder = await createRazorpayRemoteOrder(env, {
        amountInRupees: payableAmount,
        receipt: `${quote.quote_code}-${Date.now()}`.slice(0, 40),
        notes: {
          booking_code: b.booking_code,
          quote_code: quote.quote_code,
          pay_type: payType
        }
      });

      await env.DB.prepare('UPDATE booking_quotes SET razorpay_order_id = ? WHERE id = ?')
        .bind(rzpOrder.id, quote.id)
        .run();

      return Response.json({
        ok: true,
        quote_id: quote.id,
        pay_type: payType,
        payable_amount: payableAmount,
        order_id: rzpOrder.id,
        amount: rzpOrder.amount,
        currency: rzpOrder.currency,
        key_id: env.RAZORPAY_KEY_ID
      });
    }

    if (action === 'verify_quote_razorpay') {
      const quoteId = Number(body.quote_id);
      const orderId = String(body.razorpay_order_id || '').trim();
      const paymentId = String(body.razorpay_payment_id || '').trim();
      const signature = String(body.razorpay_signature || '').trim();
      const paidAmount = Math.max(0, Math.round(Number(body.paid_amount || 0)));

      const quote = await env.DB.prepare('SELECT * FROM booking_quotes WHERE id = ? AND booking_id = ?')
        .bind(quoteId, b.id)
        .first();
      if (!quote || quote.razorpay_order_id !== orderId) {
        return Response.json({ ok: false, error: 'Quote payment mismatch.' }, { status: 400 });
      }
      const valid = await verifyRazorpaySignature(orderId, paymentId, signature, env.RAZORPAY_KEY_SECRET);
      if (!valid) {
        return Response.json({ ok: false, error: 'Invalid Razorpay signature.' }, { status: 400 });
      }

      const newAdvance = Math.min(Number(quote.total_amount), Number(quote.advance_paid || 0) + paidAmount);
      const fullyPaid = newAdvance >= Number(quote.total_amount);
      const nextPayStatus = fullyPaid ? 'Paid Online' : 'Part Advance Paid';
      const nextStatus =
        quote.status === 'Completed' ? 'Completed' : fullyPaid ? 'Paid Online' : 'Advance Paid';

      await env.DB.prepare(
        `UPDATE booking_quotes
         SET advance_paid = ?, payment_mode = 'Online via Website', payment_status = ?,
             razorpay_payment_id = ?, status = ?
         WHERE id = ?`
      )
        .bind(newAdvance, nextPayStatus, paymentId, nextStatus, quote.id)
        .run();

      try {
        await createAndSendNotification(env, {
          audience: 'owner',
          orderCode: b.booking_code,
          category: 'quote_paid',
          title: `Quote Payment ₹${paidAmount} • ${quote.quote_code}`,
          body: `${b.customer_name} paid ₹${paidAmount} online for ${quote.part_name} (${nextPayStatus}).`,
          linkUrl: '/admin/?pane=bookings',
          urgency: 'high'
        });
        if (quote.technician_id) {
          await createAndSendNotification(env, {
            audience: 'technician',
            userId: quote.technician_id,
            orderCode: b.booking_code,
            category: 'quote_paid',
            title: `Part Payment Received • ${quote.quote_code}`,
            body: `${b.customer_name} paid ₹${paidAmount} online (${nextPayStatus}) for ${quote.part_name}.`,
            linkUrl: '/technician/'
          });
        }
      } catch {}

      return Response.json({ ok: true, payment_status: nextPayStatus, advance_paid: newAdvance });
    }

    if (action === 'create_razorpay_order') {
      if (b.payment_status === 'Online Paid') {
        return Response.json({ ok: false, error: 'This booking is already paid online.' }, { status: 400 });
      }
      const payableAmount =
        Number(b.service_amount || 0) > 0 ? Number(b.service_amount) : Number(b.inspection_fee || 300);

      const rzpOrder = await createRazorpayRemoteOrder(env, {
        amountInRupees: payableAmount,
        receipt: b.booking_code,
        notes: {
          booking_code: b.booking_code,
          purpose: Number(b.service_amount || 0) > 0 ? 'final_service_bill' : 'booking_inspection_fee'
        }
      });

      await env.DB.prepare('UPDATE bookings SET razorpay_order_id = ? WHERE id = ?')
        .bind(rzpOrder.id, b.id)
        .run();

      return Response.json({
        ok: true,
        order_id: rzpOrder.id,
        amount: rzpOrder.amount,
        currency: rzpOrder.currency,
        key_id: env.RAZORPAY_KEY_ID,
        payable_amount: payableAmount
      });
    }

    if (action === 'verify_razorpay_payment') {
      const orderId = String(body.razorpay_order_id || '').trim();
      const paymentId = String(body.razorpay_payment_id || '').trim();
      const signature = String(body.razorpay_signature || '').trim();

      if (!orderId || !paymentId || !signature) {
        return Response.json({ ok: false, error: 'Missing payment verification details.' }, { status: 400 });
      }
      if (b.razorpay_order_id !== orderId) {
        return Response.json({ ok: false, error: 'Payment order mismatch.' }, { status: 400 });
      }
      const valid = await verifyRazorpaySignature(orderId, paymentId, signature, env.RAZORPAY_KEY_SECRET);
      if (!valid) {
        return Response.json({ ok: false, error: 'Invalid Razorpay signature.' }, { status: 400 });
      }

      const paidAmount =
        Number(b.service_amount || 0) > 0 ? Number(b.service_amount) : Number(b.inspection_fee || 300);

      await env.DB.prepare(
        `UPDATE bookings
         SET payment_mode = 'Online via Website',
             payment_status = 'Online Paid',
             razorpay_payment_id = ?,
             cash_remit_status = 'Not Applicable',
             payout_status = CASE WHEN dispatch_status = 'Completed' THEN 'Ready' ELSE payout_status END
         WHERE id = ?`
      )
        .bind(paymentId, b.id)
        .run();

      try {
        await createAndSendNotification(env, {
          audience: 'owner',
          orderCode: b.booking_code,
          category: 'booking_paid',
          title: `Booking Paid Online • ${b.booking_code} (₹${paidAmount})`,
          body: `${b.customer_name} paid ₹${paidAmount} via Razorpay (${paymentId}).`,
          linkUrl: '/admin/?pane=bookings',
          urgency: 'high'
        });
        if (b.assigned_technician_id) {
          await createAndSendNotification(env, {
            audience: 'technician',
            userId: b.assigned_technician_id,
            orderCode: b.booking_code,
            category: 'booking_paid',
            title: `Customer Paid Online • ${b.booking_code}`,
            body: `Customer paid ₹${paidAmount} through Galaxy Reboot website. No cash collection needed!`,
            linkUrl: '/technician/'
          });
        }
      } catch {}

      return Response.json({ ok: true, payment_status: 'Online Paid', paid_amount: paidAmount });
    }

    return Response.json({ ok: false, error: 'Unknown payment action.' }, { status: 400 });
  } catch (err) {
    return Response.json({ ok: false, error: err.message || 'Could not process booking payment.' }, { status: err.status || 500 });
  }
}
