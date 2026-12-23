// functions/api/technician/jobs.js
// Technician job claiming, status updates, Dual Customer OTP verification (Start + Complete),
// Supplemental On-Site Part Quotes (Day-2 Replacement Visits), and Cash Remittance.
import { createAndSendNotification } from '../../_lib/notifications.js';
import {
  ensureTechnicianTables,
  generateFourDigitOtp,
  getSessionTechnician,
  technicianMatchesLocation
} from '../../_lib/technician-auth.js';

function timingSafeTextEqual(a, b) {
  const s1 = String(a || '').trim();
  const s2 = String(b || '').trim();
  if (!s1 || s1.length !== s2.length) return false;
  let diff = 0;
  for (let i = 0; i < s1.length; i += 1) {
    diff |= s1.charCodeAt(i) ^ s2.charCodeAt(i);
  }
  return diff === 0;
}

export async function onRequestPost({ request, env }) {
  try {
    await ensureTechnicianTables(env.DB);
    const tech = await getSessionTechnician(request, env);
    if (!tech) {
      return Response.json({ ok: false, error: 'Please log in as a technician.' }, { status: 401 });
    }
    if (tech.status !== 'Approved') {
      return Response.json(
        { ok: false, error: 'Your account must be Approved by Galaxy Reboot before taking customer jobs.' },
        { status: 403 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const action = String(body.action || '').trim();
    const bookingId = Number(body.booking_id);
    if (!bookingId) {
      return Response.json({ ok: false, error: 'Missing booking_id.' }, { status: 400 });
    }

    const booking = await env.DB.prepare('SELECT * FROM bookings WHERE id = ?').bind(bookingId).first();
    if (!booking) {
      return Response.json({ ok: false, error: 'Service booking not found.' }, { status: 404 });
    }

    if (action === 'claim') {
      if (tech.tool_mode === 'kit_hybrid' && tech.kit_total_amount > 0 && tech.kit_upfront_paid < tech.kit_upfront_amount) {
        return Response.json(
          {
            ok: false,
            error: `Please complete your ${tech.kit_upfront_pct}% toolkit deposit (₹${tech.kit_upfront_amount}) before claiming jobs.`
          },
          { status: 403 }
        );
      }
      if (!technicianMatchesLocation(tech, booking.customer_pincode, booking.district || booking.area)) {
        return Response.json({ ok: false, error: 'This booking is outside your active PIN coverage.' }, { status: 403 });
      }
      const res = await env.DB.prepare(
        `UPDATE bookings
         SET assigned_technician_id = ?, assigned_technician_name = ?, dispatch_status = 'Assigned',
             status = 'Scheduled', commission_pct = ?, payout_cycle = ?
         WHERE id = ? AND assigned_technician_id IS NULL AND status NOT IN ('Completed', 'Cancelled')`
      )
        .bind(tech.id, tech.full_name, tech.commission_pct, tech.payout_cycle, bookingId)
        .run();

      if (!res.meta || res.meta.changes === 0) {
        return Response.json({ ok: false, error: 'This booking was already claimed or closed.' }, { status: 409 });
      }

      try {
        await createAndSendNotification(env, {
          audience: 'customer',
          userId: booking.user_id || null,
          phone: booking.phone,
          orderCode: booking.booking_code,
          category: 'booking_update',
          title: `Technician Assigned: ${tech.full_name}`,
          body: `${tech.full_name} (${tech.qualification}) is assigned to ${booking.booking_code}. Share your Start OTP only when they arrive at your door.`,
          linkUrl: `/#book`
        });
      } catch {}

      return Response.json({ ok: true, message: `Claimed booking ${booking.booking_code}` });
    }

    if (Number(booking.assigned_technician_id) !== Number(tech.id)) {
      return Response.json({ ok: false, error: 'This booking is not assigned to you.' }, { status: 403 });
    }

    if (action === 'accept' || action === 'on_the_way') {
      const nextDispatch = action === 'on_the_way' ? 'On the Way' : 'Accepted';
      await env.DB.prepare("UPDATE bookings SET dispatch_status = ?, status = 'Scheduled' WHERE id = ?")
        .bind(nextDispatch, bookingId)
        .run();

      try {
        await createAndSendNotification(env, {
          audience: 'customer',
          userId: booking.user_id || null,
          phone: booking.phone,
          orderCode: booking.booking_code,
          category: 'booking_update',
          title:
            nextDispatch === 'On the Way'
              ? `${tech.full_name} is on the way 🛵`
              : `Technician Confirmed: ${tech.full_name}`,
          body:
            nextDispatch === 'On the Way'
              ? `Keep your Start OTP ready when ${tech.full_name} arrives. Need directions? Use Track Booking chat or call Galaxy Reboot Desk.`
              : `${tech.full_name} accepted ${booking.booking_code} for ${booking.preferred_slot || 'your slot'}.`,
          linkUrl: `/#book`
        });
      } catch {}

      return Response.json({ ok: true, dispatch_status: nextDispatch });
    }

    if (action === 'verify_start_otp') {
      if (booking.start_verified_at) {
        return Response.json({ ok: true, alreadyVerified: true, dispatch_status: booking.dispatch_status });
      }
      const otpInput = String(body.otp || '').trim();
      if (!booking.start_otp || !timingSafeTextEqual(otpInput, booking.start_otp)) {
        return Response.json(
          {
            ok: false,
            error: 'Incorrect Start OTP. Ask the customer for the 4-digit Start Code shown in their booking tracker.'
          },
          { status: 400 }
        );
      }

      const nowIso = new Date().toISOString();
      await env.DB.prepare(
        "UPDATE bookings SET dispatch_status = 'In Progress', status = 'In Progress', start_verified_at = ? WHERE id = ?"
      )
        .bind(nowIso, bookingId)
        .run();

      try {
        await createAndSendNotification(env, {
          audience: 'customer',
          userId: booking.user_id || null,
          phone: booking.phone,
          orderCode: booking.booking_code,
          category: 'booking_update',
          title: `Service Started • ${booking.booking_code}`,
          body: `${tech.full_name} verified your Start OTP and began servicing. Share your Completion OTP only after checking your device.`,
          linkUrl: `/#book`
        });
      } catch {}

      return Response.json({ ok: true, dispatch_status: 'In Progress', start_verified_at: nowIso });
    }

    if (action === 'verify_complete_otp') {
      if (!booking.start_verified_at) {
        return Response.json(
          { ok: false, error: 'Verify the Customer Start OTP before completing the service.' },
          { status: 400 }
        );
      }
      const otpInput = String(body.otp || '').trim();
      if (!booking.complete_otp || !timingSafeTextEqual(otpInput, booking.complete_otp)) {
        return Response.json(
          {
            ok: false,
            error: 'Incorrect Completion OTP. Ask the customer for their 4-digit Completion Code after inspecting the work.'
          },
          { status: 400 }
        );
      }

      const laborAmount = Math.max(0, Math.round(Number(body.labor_amount ?? body.service_amount ?? 0)));
      const partsAmount = Math.max(0, Math.round(Number(body.parts_amount || 0)));
      const serviceAmount = partsAmount + laborAmount;
      if (serviceAmount < 100) {
        return Response.json({ ok: false, error: 'Enter the valid final service bill amount (minimum ₹100).' }, { status: 400 });
      }

      const collectionMethod =
        body.collection_method === 'Cash at Doorstep' ? 'Cash at Doorstep' : 'Online via Website';
      const commissionPct = Number(tech.commission_pct ?? booking.commission_pct ?? 25);
      // Platform keeps 100% of spare parts cost + platform % of service labor; technician earns remaining % of labor!
      const commissionOnLabor = Math.round((laborAmount * commissionPct) / 100);
      const netPayout = Math.max(0, laborAmount - commissionOnLabor);
      const platformKeepTotal = partsAmount + commissionOnLabor;
      const completedAt = new Date().toISOString();

      const alreadyOnlinePaid = booking.payment_status === 'Online Paid';
      const paymentStatus =
        alreadyOnlinePaid
          ? 'Online Paid'
          : collectionMethod === 'Cash at Doorstep'
            ? 'Cash Collected'
            : 'Awaiting Customer Website Payment';
      const cashRemitStatus =
        collectionMethod === 'Cash at Doorstep' && !alreadyOnlinePaid
          ? 'Pending Remit'
          : 'Not Applicable';

      await env.DB.prepare(
        `UPDATE bookings
         SET dispatch_status = 'Completed',
             status = 'Completed',
             service_amount = ?,
             parts_amount = ?,
             labor_amount = ?,
             payment_mode = ?,
             payment_status = ?,
             cash_remit_status = ?,
             commission_pct = ?,
             commission_amount = ?,
             technician_net_payout = ?,
             payout_status = ?,
             payout_cycle = ?,
             completed_at = ?
         WHERE id = ?`
      )
        .bind(
          serviceAmount,
          partsAmount,
          laborAmount,
          alreadyOnlinePaid ? 'Online via Website' : collectionMethod,
          paymentStatus,
          cashRemitStatus,
          commissionPct,
          platformKeepTotal,
          netPayout,
          cashRemitStatus === 'Pending Remit' ? 'Pending' : 'Ready',
          tech.payout_cycle,
          completedAt,
          bookingId
        )
        .run();

      try {
        await createAndSendNotification(env, {
          audience: 'customer',
          userId: booking.user_id || null,
          phone: booking.phone,
          orderCode: booking.booking_code,
          category: 'booking_update',
          title: `Service Completed • ${booking.booking_code}`,
          body:
            paymentStatus === 'Awaiting Customer Website Payment'
              ? `Final bill ₹${serviceAmount.toLocaleString('en-IN')}. Please pay online in Track Booking via Razorpay / UPI.`
              : `Thank you! Service bill ₹${serviceAmount.toLocaleString('en-IN')} (${paymentStatus}).`,
          linkUrl: `/#book`
        });

        await createAndSendNotification(env, {
          audience: 'owner',
          orderCode: booking.booking_code,
          category: 'booking_completed',
          title: `Job Completed ${booking.booking_code} • ₹${serviceAmount.toLocaleString('en-IN')}`,
          body: `Tech: ${tech.full_name} • Labor ₹${laborAmount} / Parts ₹${partsAmount} • ${paymentStatus}${cashRemitStatus === 'Pending Remit' ? ' (Cash remittance due from tech)' : ''}`,
          linkUrl: '/admin/?pane=technicians',
          urgency: 'high'
        });
      } catch {}

      return Response.json({
        ok: true,
        dispatch_status: 'Completed',
        payment_status: paymentStatus,
        technician_net_payout: netPayout,
        cash_remit_status: cashRemitStatus
      });
    }

    if (action === 'add_quote') {
      const partName = String(body.part_name || '').trim().slice(0, 120);
      const issueNote = String(body.issue_note || '').trim().slice(0, 300);
      const productId = Number(body.product_id || 0) || null;
      const partPrice = Math.max(0, Math.round(Number(body.part_price || 0)));
      const laborPrice = Math.max(0, Math.round(Number(body.labor_price || 0)));
      const totalAmount = partPrice + laborPrice;
      const followUpDate = String(body.follow_up_date || '').trim().slice(0, 20);

      if (!partName || totalAmount < 100) {
        return Response.json(
          { ok: false, error: 'Enter the needed part/repair description and valid amount (minimum ₹100).' },
          { status: 400 }
        );
      }

      const quoteCode = `GRQ-${Math.floor(100000 + Math.random() * 900000)}`;
      const startOtp = generateFourDigitOtp();
      const completeOtp = generateFourDigitOtp();
      const commissionPct = Number(tech.commission_pct ?? 25);
      const commissionOnLabor = Math.round((laborPrice * commissionPct) / 100);
      const netPayout = Math.max(0, laborPrice - commissionOnLabor);
      const platformKeepTotal = partPrice + commissionOnLabor;
      const nowIso = new Date().toISOString();

      await env.DB.prepare(
        `INSERT INTO booking_quotes (
          quote_code, booking_id, booking_code, technician_id, technician_name, product_id,
          part_name, issue_note, part_price, labor_price, total_amount, advance_paid,
          payment_mode, payment_status, follow_up_date, follow_up_start_otp, follow_up_complete_otp,
          commission_amount, technician_net_payout, status, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 'Pay on Replacement Day', 'Pending Approval', ?, ?, ?, ?, ?, 'Pending Approval', ?)`
      )
        .bind(
          quoteCode,
          booking.id,
          booking.booking_code,
          tech.id,
          tech.full_name,
          productId,
          partName,
          issueNote,
          partPrice,
          laborPrice,
          totalAmount,
          followUpDate,
          startOtp,
          completeOtp,
          platformKeepTotal,
          netPayout,
          nowIso
        )
        .run();

      try {
        await createAndSendNotification(env, {
          audience: 'customer',
          userId: booking.user_id || null,
          phone: booking.phone,
          orderCode: booking.booking_code,
          category: 'quote_created',
          title: `Extra Issue Found: ${partName} (${booking.booking_code})`,
          body: `Estimate: Part ₹${partPrice} + Fitting ₹${laborPrice} = ₹${totalAmount}. Open Track Booking to approve & pay advance or schedule replacement.`,
          linkUrl: `/#book`,
          urgency: 'high'
        });
        await createAndSendNotification(env, {
          audience: 'owner',
          orderCode: booking.booking_code,
          category: 'quote_created',
          title: `Follow-Up Part Quote ${quoteCode} • ₹${totalAmount}`,
          body: `${tech.full_name} logged "${partName}" (Part ₹${partPrice} + Labor ₹${laborPrice}) for ${booking.booking_code}.`,
          linkUrl: '/admin/?pane=bookings'
        });
      } catch {}

      return Response.json({ ok: true, quote_code: quoteCode, total_amount: totalAmount });
    }

    if (action === 'start_followup_otp' || action === 'complete_followup_otp' || action === 'submit_quote_remittance') {
      const quoteId = Number(body.quote_id);
      const quote = await env.DB.prepare(
        'SELECT * FROM booking_quotes WHERE id = ? AND booking_id = ? AND technician_id = ?'
      )
        .bind(quoteId, booking.id, tech.id)
        .first();
      if (!quote) {
        return Response.json({ ok: false, error: 'Follow-up quote not found.' }, { status: 404 });
      }

      if (action === 'start_followup_otp') {
        const otpInput = String(body.otp || '').trim();
        if (!timingSafeTextEqual(otpInput, quote.follow_up_start_otp)) {
          return Response.json({ ok: false, error: 'Incorrect Follow-Up Start OTP.' }, { status: 400 });
        }
        const nowIso = new Date().toISOString();
        await env.DB.prepare(
          "UPDATE booking_quotes SET status = 'In Progress', follow_up_started_at = ? WHERE id = ?"
        )
          .bind(nowIso, quote.id)
          .run();
        return Response.json({ ok: true, status: 'In Progress' });
      }

      if (action === 'complete_followup_otp') {
        if (!quote.follow_up_started_at) {
          return Response.json({ ok: false, error: 'Verify Follow-Up Start OTP first.' }, { status: 400 });
        }
        const otpInput = String(body.otp || '').trim();
        if (!timingSafeTextEqual(otpInput, quote.follow_up_complete_otp)) {
          return Response.json({ ok: false, error: 'Incorrect Follow-Up Completion OTP.' }, { status: 400 });
        }
        const remaining = Math.max(0, Number(quote.total_amount || 0) - Number(quote.advance_paid || 0));
        const collectionMethod =
          body.collection_method === 'Cash at Doorstep' ? 'Cash at Doorstep' : 'Online via Website';
        const nowIso = new Date().toISOString();

        let nextPayStatus = quote.payment_status;
        let nextCashRemit = quote.cash_remit_status;
        if (remaining === 0) {
          nextPayStatus = 'Paid Online';
          nextCashRemit = 'Not Applicable';
        } else if (collectionMethod === 'Cash at Doorstep') {
          nextPayStatus = `Cash Balance Collected (₹${remaining})`;
          nextCashRemit = 'Pending Remit';
        } else {
          nextPayStatus = `Awaiting Customer Online Balance (₹${remaining})`;
          nextCashRemit = 'Not Applicable';
        }

        await env.DB.prepare(
          `UPDATE booking_quotes
           SET status = 'Completed',
               payment_mode = ?,
               payment_status = ?,
               cash_remit_status = ?,
               payout_status = ?,
               follow_up_completed_at = ?
           WHERE id = ?`
        )
          .bind(
            remaining === 0 ? 'Online via Website' : collectionMethod,
            nextPayStatus,
            nextCashRemit,
            nextCashRemit === 'Pending Remit' ? 'Pending' : 'Ready',
            nowIso,
            quote.id
          )
          .run();

        try {
          await createAndSendNotification(env, {
            audience: 'owner',
            orderCode: booking.booking_code,
            category: 'quote_completed',
            title: `Replacement Completed ${quote.quote_code} • ₹${quote.total_amount}`,
            body: `${tech.full_name} replaced ${quote.part_name}. ${nextPayStatus}.`,
            linkUrl: '/admin/?pane=technicians',
            urgency: 'high'
          });
        } catch {}

        return Response.json({ ok: true, status: 'Completed', payment_status: nextPayStatus });
      }

      if (action === 'submit_quote_remittance') {
        const remitRef = String(body.cash_remit_ref || '').trim().slice(0, 120);
        if (!remitRef) return Response.json({ ok: false, error: 'Enter UPI UTR / handover ref.' }, { status: 400 });
        await env.DB.prepare(
          "UPDATE booking_quotes SET cash_remit_ref = ?, cash_remit_status = 'Submitted for Verification' WHERE id = ?"
        )
          .bind(remitRef, quote.id)
          .run();
        return Response.json({ ok: true, cash_remit_status: 'Submitted for Verification' });
      }
    }

    if (action === 'submit_remittance') {
      const remitRef = String(body.cash_remit_ref || '').trim().slice(0, 120);
      if (!remitRef) {
        return Response.json({ ok: false, error: 'Enter your UPI UTR / cash handover reference.' }, { status: 400 });
      }
      if (booking.payment_mode !== 'Cash at Doorstep') {
        return Response.json({ ok: false, error: 'Cash remittance applies only to Cash at Doorstep jobs.' }, { status: 400 });
      }

      await env.DB.prepare(
        "UPDATE bookings SET cash_remit_ref = ?, cash_remit_status = 'Submitted for Verification' WHERE id = ? AND assigned_technician_id = ?"
      )
        .bind(remitRef, bookingId, tech.id)
        .run();

      try {
        await createAndSendNotification(env, {
          audience: 'owner',
          orderCode: booking.booking_code,
          category: 'cash_remittance',
          title: `Cash Remittance Submitted • ${booking.booking_code}`,
          body: `${tech.full_name} remitted ₹${Number(booking.service_amount || 0).toLocaleString('en-IN')} (Ref: ${remitRef}). Verify in Owner Studio.`,
          linkUrl: '/admin/?pane=technicians',
          urgency: 'high'
        });
      } catch {}

      return Response.json({ ok: true, cash_remit_status: 'Submitted for Verification' });
    }

    return Response.json({ ok: false, error: 'Unknown job action.' }, { status: 400 });
  } catch (err) {
    return Response.json({ ok: false, error: err.message || 'Job update failed.' }, { status: 500 });
  }
}
