// functions/api/bookings.js
import { getSessionUser } from '../_lib/auth.js';
import {
  createAndSendNotification,
  notifyCustomerBookingUpdate,
  notifyOwnerNewBooking
} from '../_lib/notifications.js';
import { isOwnerApiAuthorized } from '../_lib/owner-auth.js';
import { checkRateLimit, getClientIp } from '../_lib/rate-limit.js';
import { cancelReferralEvent, lookupAndCalculatePromo, recordReferralEvent } from '../_lib/promo.js';
import {
  ensureBookingsDispatchColumns,
  findMatchingTechnicians,
  generateFourDigitOtp
} from '../_lib/technician-auth.js';
import { detectDistrictFromPincode } from '../_lib/technician-kits.js';

export async function onRequestGet({ request, env }) {
  if (!(await isOwnerApiAuthorized(request, env))) {
    return Response.json({ ok: false, error: 'Owner authorization required.' }, { status: 401 });
  }
  await ensureBookingsDispatchColumns(env.DB);
  const [{ results: bookings }, { results: quotes }] = await Promise.all([
    env.DB.prepare('SELECT * FROM bookings ORDER BY id DESC LIMIT 200').all(),
    env.DB.prepare('SELECT * FROM booking_quotes ORDER BY id DESC LIMIT 200').all().catch(() => ({ results: [] }))
  ]);

  const quotesByBooking = new Map();
  for (const q of quotes || []) {
    const arr = quotesByBooking.get(q.booking_id) || [];
    arr.push(q);
    quotesByBooking.set(q.booking_id, arr);
  }

  return Response.json({
    ok: true,
    isAdmin: true,
    bookings: (bookings || []).map((b) => ({
      ...b,
      quotes: quotesByBooking.get(b.id) || []
    }))
  });
}

export async function onRequestPost({ request, env }) {
  try {
    await ensureBookingsDispatchColumns(env.DB);
    const rl = await checkRateLimit(env.DB, `booking:${getClientIp(request)}`, 6, 60 * 60 * 1000);
    if (!rl.allowed) {
      return Response.json(
        { ok: false, error: `Too many booking requests. Please wait ${rl.retryAfterSec}s.` },
        { status: 429 }
      );
    }
    const sessionUser = await getSessionUser(request, env);

    const data = await request.json().catch(() => ({}));
    const customerName = String(data.customerName || sessionUser?.name || '').trim().slice(0, 80);
    const phone = String(data.phone || sessionUser?.phone || '').trim().slice(0, 20);
    const customerPincode = String(data.customerPincode || data.pincode || '')
      .replace(/\D/g, '')
      .slice(0, 6);
    const detectedDistrict = detectDistrictFromPincode(customerPincode);
    const district = String(data.district || detectedDistrict || '').trim().slice(0, 60);
    const area = String(data.area || (district ? `${district} (${customerPincode || 'Area'})` : 'Kalyani'))
      .trim()
      .slice(0, 80);
    const deviceType = String(data.deviceType || 'Laptop').trim().slice(0, 80);
    const serviceNeeded = String(data.serviceNeeded || '').trim().slice(0, 140);
    const visitMode = String(data.visitMode || 'Home Doorstep Visit').trim().slice(0, 60);
    const preferredDate = String(data.preferredDate || '').trim().slice(0, 20);
    const preferredSlot = String(data.preferredSlot || '').trim().slice(0, 40);
    const paymentMode =
      data.paymentMode === 'Cash at Doorstep' ? 'Cash at Doorstep' : 'Online via Website';
    const rawPromo = String(data.promoCode || '').trim().toUpperCase().slice(0, 30);
    let promoCode = '';
    if (rawPromo) {
      const promoResult = await lookupAndCalculatePromo(env.DB, rawPromo, 0, 0);
      if (promoResult) promoCode = promoResult.code;
    }
    const courierDetails = String(data.courierDetails || '').trim().slice(0, 400);
    const notes = String(data.notes || '').trim().slice(0, 500);

    if (!customerName || phone.replace(/\D/g, '').length < 10) {
      return Response.json(
        { ok: false, error: 'Please enter your name and valid 10-digit mobile number.' },
        { status: 400 }
      );
    }
    if (visitMode === 'Home Doorstep Visit' && customerPincode && !/^\d{6}$/.test(customerPincode)) {
      return Response.json({ ok: false, error: 'Please enter a valid 6-digit PIN code.' }, { status: 400 });
    }

    const bookingCode = `GRB-${Math.floor(100000 + Math.random() * 900000)}`;
    const startOtp = generateFourDigitOtp();
    const completeOtp = generateFourDigitOtp();
    const createdAt = new Date().toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    await env.DB.prepare(
      `INSERT INTO bookings (
        booking_code, user_id, customer_name, phone, area, customer_pincode, district,
        device_type, service_needed, visit_mode, preferred_date, preferred_slot,
        promo_code, courier_details, notes, payment_mode, payment_status,
        dispatch_status, start_otp, complete_otp, status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending', 'Unassigned', ?, ?, 'New', ?)`
    )
      .bind(
        bookingCode,
        sessionUser?.id || null,
        customerName,
        phone,
        area,
        customerPincode,
        district,
        deviceType,
        serviceNeeded,
        visitMode,
        preferredDate,
        preferredSlot,
        promoCode,
        courierDetails,
        notes,
        paymentMode,
        startOtp,
        completeOtp,
        createdAt
      )
      .run();

    if (promoCode) {
      try {
        await recordReferralEvent(env.DB, {
          promoCode,
          eventType: 'booking',
          refCodeId: bookingCode,
          customerName,
          areaOrPin: customerPincode || area,
          grossAmount: 0
        });
      } catch {}
    }

    // Notify Owner, Customer (with Start & Completion OTPs), and Nearby Approved Technicians
    let nearbyTechCount = 0;
    try {
      const bookingPayload = {
        booking_code: bookingCode,
        user_id: sessionUser?.id || null,
        customer_name: customerName,
        phone,
        area: customerPincode ? `${area} (${customerPincode})` : area,
        device_type: deviceType,
        service_needed: serviceNeeded,
        visit_mode: visitMode,
        status: 'New'
      };
      await notifyOwnerNewBooking(env, bookingPayload);
      await notifyCustomerBookingUpdate(env, bookingPayload, true);

      if (visitMode === 'Home Doorstep Visit') {
        const nearby = await findMatchingTechnicians(env.DB, {
          pincode: customerPincode,
          district
        });
        nearbyTechCount = nearby.length;
        for (const tech of nearby.slice(0, 10)) {
          await createAndSendNotification(env, {
            audience: 'technician',
            userId: tech.id,
            orderCode: bookingCode,
            category: 'nearby_job',
            title: `Nearby Job Available • ${customerPincode || area}`,
            body: `${deviceType}: ${serviceNeeded}. Open Technician Portal to claim ${bookingCode}.`,
            linkUrl: '/technician/',
            urgency: 'high'
          });
        }
      }
    } catch {}

    return Response.json(
      {
        ok: true,
        booking_code: bookingCode,
        promo_code: promoCode,
        start_otp: startOtp,
        complete_otp: completeOtp,
        nearby_technicians_count: nearbyTechCount,
        created_at: createdAt
      },
      { status: 201 }
    );
  } catch (err) {
    return Response.json({ ok: false, error: err.message || 'Could not save booking.' }, { status: 400 });
  }
}

export async function onRequestPut({ request, env }) {
  if (!(await isOwnerApiAuthorized(request, env))) {
    return Response.json({ ok: false, error: 'Owner authorization required.' }, { status: 401 });
  }
  await ensureBookingsDispatchColumns(env.DB);
  const data = await request.json().catch(() => ({}));
  const id = Number(data.id);
  const status = String(data.status || 'New').slice(0, 40);
  if (!id) {
    return Response.json({ ok: false, error: 'Missing booking id.' }, { status: 400 });
  }
  const existing = await env.DB.prepare('SELECT * FROM bookings WHERE id = ?').bind(id).first();
  await env.DB.prepare('UPDATE bookings SET status = ? WHERE id = ?').bind(status, id).run();
  if (existing && status === 'Cancelled') {
    try {
      await cancelReferralEvent(env.DB, existing.booking_code);
    } catch {}
  }
  if (existing && existing.status !== status) {
    try {
      await notifyCustomerBookingUpdate(env, { ...existing, status }, false);
    } catch {}
  }
  return Response.json({ ok: true });
}

export async function onRequestDelete({ request, env }) {
  if (!(await isOwnerApiAuthorized(request, env))) {
    return Response.json({ ok: false, error: 'Owner authorization required.' }, { status: 401 });
  }
  await ensureBookingsDispatchColumns(env.DB);
  const url = new URL(request.url);
  const id = Number(url.searchParams.get('id'));
  if (!id) {
    return Response.json({ ok: false, error: 'Missing booking id.' }, { status: 400 });
  }
  const existing = await env.DB.prepare('SELECT booking_code FROM bookings WHERE id = ?').bind(id).first();
  if (existing) {
    try {
      await cancelReferralEvent(env.DB, existing.booking_code);
    } catch {}
  }
  await env.DB.prepare('DELETE FROM bookings WHERE id = ?').bind(id).run();
  return Response.json({ ok: true });
}
