// functions/api/booking-messages.js
// Privacy-masked coordination chat between Customer, Assigned Technician, and Owner Studio.
// Neither customer nor technician exposes their personal phone number.
import { getSessionUser, normalizePhone } from '../_lib/auth.js';
import { createAndSendNotification } from '../_lib/notifications.js';
import { isOwnerApiAuthorized } from '../_lib/owner-auth.js';
import { ensureTechnicianTables, getSessionTechnician } from '../_lib/technician-auth.js';

async function resolveMessageActor(request, env, bookingCode, phone) {
  await ensureTechnicianTables(env.DB);
  const code = String(bookingCode || '').trim().toUpperCase();
  if (!code) return { error: 'Missing booking_code.', status: 400 };
  const booking = await env.DB.prepare('SELECT * FROM bookings WHERE booking_code = ?').bind(code).first();
  if (!booking) return { error: 'Booking not found.', status: 404 };

  if (await isOwnerApiAuthorized(request, env)) {
    return { booking, role: 'owner', name: 'Galaxy Reboot Desk' };
  }
  const tech = await getSessionTechnician(request, env);
  if (tech && Number(booking.assigned_technician_id) === Number(tech.id)) {
    return { booking, role: 'technician', name: tech.full_name, tech };
  }
  const sessionUser = await getSessionUser(request, env);
  const bookingPhone = normalizePhone(booking.phone);
  const inputPhone = normalizePhone(phone);
  const isCustSession = Boolean(
    sessionUser && (Number(booking.user_id) === Number(sessionUser.id) || (bookingPhone && bookingPhone === sessionUser.phone))
  );
  const isCustPhone = Boolean(inputPhone && bookingPhone && inputPhone === bookingPhone);
  if (isCustSession || isCustPhone) {
    return { booking, role: 'customer', name: booking.customer_name };
  }

  return { error: 'Unauthorized for this booking conversation.', status: 401 };
}

export async function onRequestGet({ request, env }) {
  try {
    const url = new URL(request.url);
    const actor = await resolveMessageActor(
      request,
      env,
      url.searchParams.get('booking_code'),
      url.searchParams.get('phone')
    );
    if (actor.error) {
      return Response.json({ ok: false, error: actor.error }, { status: actor.status });
    }
    const { results } = await env.DB.prepare(
      'SELECT id, sender_role, sender_name, message, created_at FROM booking_messages WHERE booking_id = ? ORDER BY id ASC LIMIT 80'
    )
      .bind(actor.booking.id)
      .all();

    return Response.json({ ok: true, role: actor.role, messages: results || [] });
  } catch (err) {
    return Response.json({ ok: false, error: err.message || 'Could not load messages.' }, { status: 500 });
  }
}

export async function onRequestPost({ request, env }) {
  try {
    const body = await request.json().catch(() => ({}));
    const actor = await resolveMessageActor(request, env, body.booking_code, body.phone);
    if (actor.error) {
      return Response.json({ ok: false, error: actor.error }, { status: actor.status });
    }

    const message = String(body.message || '').trim().slice(0, 500);
    if (!message) {
      return Response.json({ ok: false, error: 'Message cannot be empty.' }, { status: 400 });
    }

    const nowIso = new Date().toISOString();
    await env.DB.prepare(
      'INSERT INTO booking_messages (booking_id, booking_code, sender_role, sender_name, message, created_at) VALUES (?, ?, ?, ?, ?, ?)'
    )
      .bind(actor.booking.id, actor.booking.booking_code, actor.role, actor.name, message, nowIso)
      .run();

    try {
      if (actor.role === 'technician') {
        await createAndSendNotification(env, {
          audience: 'customer',
          userId: actor.booking.user_id || null,
          phone: actor.booking.phone,
          orderCode: actor.booking.booking_code,
          category: 'booking_message',
          title: `Message from ${actor.name} (${actor.booking.booking_code})`,
          body: message,
          linkUrl: '/#book',
          urgency: 'high'
        });
      } else if (actor.role === 'customer' && actor.booking.assigned_technician_id) {
        await createAndSendNotification(env, {
          audience: 'technician',
          userId: actor.booking.assigned_technician_id,
          orderCode: actor.booking.booking_code,
          category: 'booking_message',
          title: `Directions from Customer (${actor.booking.booking_code})`,
          body: message,
          linkUrl: '/technician/',
          urgency: 'high'
        });
      }
    } catch {}

    return Response.json({ ok: true, created_at: nowIso });
  } catch (err) {
    return Response.json({ ok: false, error: err.message || 'Could not send message.' }, { status: 500 });
  }
}
