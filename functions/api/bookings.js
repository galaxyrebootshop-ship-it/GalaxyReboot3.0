// functions/api/bookings.js
import { getSessionUser } from '../_lib/auth.js';
import { notifyCustomerBookingUpdate, notifyOwnerNewBooking } from '../_lib/notifications.js';
import { isOwnerApiAuthorized } from '../_lib/owner-auth.js';
import { checkRateLimit, getClientIp } from '../_lib/rate-limit.js';
import { cancelReferralEvent, lookupAndCalculatePromo, recordReferralEvent } from '../_lib/promo.js';

async function ensureBookingsTable(db) {
  await db.prepare(`
    CREATE TABLE IF NOT EXISTS bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      booking_code TEXT NOT NULL UNIQUE,
      user_id INTEGER DEFAULT NULL,
      customer_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      area TEXT NOT NULL,
      device_type TEXT NOT NULL,
      service_needed TEXT NOT NULL,
      visit_mode TEXT NOT NULL,
      preferred_date TEXT DEFAULT '',
      preferred_slot TEXT DEFAULT '',
      promo_code TEXT DEFAULT '',
      courier_details TEXT DEFAULT '',
      notes TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'New',
      created_at TEXT NOT NULL
    )
  `).run();
  try {
    await db.prepare('ALTER TABLE bookings ADD COLUMN user_id INTEGER DEFAULT NULL').run();
  } catch {}
  try {
    await db.prepare("ALTER TABLE bookings ADD COLUMN promo_code TEXT DEFAULT ''").run();
  } catch {}
}

export async function onRequestGet({ request, env }) {
  if (!(await isOwnerApiAuthorized(request, env))) {
    return Response.json({ ok: false, error: 'Owner authorization required.' }, { status: 401 });
  }
  await ensureBookingsTable(env.DB);
  const { results } = await env.DB.prepare(
    'SELECT * FROM bookings ORDER BY id DESC LIMIT 200'
  ).all();
  return Response.json({ ok: true, isAdmin: true, bookings: results || [] });
}

export async function onRequestPost({ request, env }) {
  try {
    await ensureBookingsTable(env.DB);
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
    const area = String(data.area || 'Kalyani').trim().slice(0, 80);
    const deviceType = String(data.deviceType || 'Laptop').trim().slice(0, 80);
    const serviceNeeded = String(data.serviceNeeded || '').trim().slice(0, 140);
    const visitMode = String(data.visitMode || 'Home Doorstep Visit').trim().slice(0, 60);
    const preferredDate = String(data.preferredDate || '').trim().slice(0, 20);
    const preferredSlot = String(data.preferredSlot || '').trim().slice(0, 40);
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

    const bookingCode = `GRB-${Math.floor(100000 + Math.random() * 900000)}`;
    const createdAt = new Date().toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    await env.DB.prepare(
      `INSERT INTO bookings (
        booking_code, user_id, customer_name, phone, area, device_type, service_needed,
        visit_mode, preferred_date, preferred_slot, promo_code, courier_details, notes, status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'New', ?)`
    )
      .bind(
        bookingCode,
        sessionUser?.id || null,
        customerName,
        phone,
        area,
        deviceType,
        serviceNeeded,
        visitMode,
        preferredDate,
        preferredSlot,
        promoCode,
        courierDetails,
        notes,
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
          areaOrPin: area,
          grossAmount: 0
        });
      } catch {}
    }

    try {
      const bookingPayload = {
        booking_code: bookingCode,
        user_id: sessionUser?.id || null,
        customer_name: customerName,
        phone,
        area,
        device_type: deviceType,
        service_needed: serviceNeeded,
        visit_mode: visitMode,
        status: 'New'
      };
      await notifyOwnerNewBooking(env, bookingPayload);
      await notifyCustomerBookingUpdate(env, bookingPayload, true);
    } catch {}

    return Response.json({ ok: true, booking_code: bookingCode, promo_code: promoCode, created_at: createdAt }, { status: 201 });
  } catch (err) {
    return Response.json({ ok: false, error: err.message || 'Could not save booking.' }, { status: 400 });
  }
}

export async function onRequestPut({ request, env }) {
  if (!(await isOwnerApiAuthorized(request, env))) {
    return Response.json({ ok: false, error: 'Owner authorization required.' }, { status: 401 });
  }
  await ensureBookingsTable(env.DB);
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
  await ensureBookingsTable(env.DB);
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
