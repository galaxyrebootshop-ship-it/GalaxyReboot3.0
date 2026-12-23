// functions/api/booking-call.js
// Privacy-masked call bridge endpoint (Exotel / Twilio Click-to-Call when configured)
// + instant Web Push & Masked Landmark Relay fallback when cloud telephony keys are not set yet.
import { createAndSendNotification } from '../_lib/notifications.js';
import { checkRateLimit, getClientIp } from '../_lib/rate-limit.js';
import { ensureTechnicianTables, getSessionTechnician } from '../_lib/technician-auth.js';

function toE164India(phone) {
  const digits = String(phone || '').replace(/\D/g, '').slice(-10);
  return digits.length === 10 ? `+91${digits}` : '';
}

export async function onRequestPost({ request, env }) {
  try {
    await ensureTechnicianTables(env.DB);
    const tech = await getSessionTechnician(request, env);
    if (!tech) {
      return Response.json({ ok: false, error: 'Technician login required.' }, { status: 401 });
    }

    const rl = await checkRateLimit(env.DB, `masked_call:${tech.id}:${getClientIp(request)}`, 12, 15 * 60 * 1000);
    if (!rl.allowed) {
      return Response.json({ ok: false, error: `Please wait ${rl.retryAfterSec}s before placing another call.` }, { status: 429 });
    }

    const body = await request.json().catch(() => ({}));
    const bookingId = Number(body.booking_id);
    if (!bookingId) return Response.json({ ok: false, error: 'Missing booking_id.' }, { status: 400 });

    const booking = await env.DB.prepare('SELECT * FROM bookings WHERE id = ?').bind(bookingId).first();
    if (!booking || Number(booking.assigned_technician_id) !== Number(tech.id)) {
      return Response.json({ ok: false, error: 'Booking not assigned to you.' }, { status: 403 });
    }

    const techE164 = toE164India(tech.phone);
    const custE164 = toE164India(booking.phone);
    if (!techE164 || !custE164) {
      return Response.json({ ok: false, error: 'Invalid customer or technician phone number.' }, { status: 400 });
    }

    // Option 1: Exotel Server-to-Server Masked Call Bridge (India)
    if (env.EXOTEL_SID && env.EXOTEL_API_KEY && env.EXOTEL_API_TOKEN && env.EXOTEL_CALLER_ID) {
      const subdomain = env.EXOTEL_SUBDOMAIN || 'api.exotel.com';
      const url = `https://${subdomain}/v1/Accounts/${encodeURIComponent(env.EXOTEL_SID)}/Calls/connect.json`;
      const form = new URLSearchParams({
        From: techE164,
        To: custE164,
        CallerId: env.EXOTEL_CALLER_ID,
        CallType: 'trans'
      });
      const auth = btoa(`${env.EXOTEL_API_KEY}:${env.EXOTEL_API_TOKEN}`);
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: form.toString()
      });
      const out = await res.json().catch(() => ({}));
      if (!res.ok) {
        return Response.json(
          { ok: false, error: out?.RestException?.Message || 'Exotel masked call failed.' },
          { status: 502 }
        );
      }
      return Response.json({
        ok: true,
        bridged: true,
        provider: 'Exotel',
        message: 'Masked bridge call started! Your phone will ring first, and the customer will only see the Galaxy Reboot virtual number.'
      });
    }

    // Option 2: Twilio Masked Two-Leg Bridge
    if (env.TWILIO_ACCOUNT_SID && env.TWILIO_AUTH_TOKEN && env.TWILIO_FROM_NUMBER) {
      const url = `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(env.TWILIO_ACCOUNT_SID)}/Calls.json`;
      const twiml = `<Response><Say voice="alice">Connecting you to your Galaxy Reboot customer.</Say><Dial callerId="${env.TWILIO_FROM_NUMBER}">${custE164}</Dial></Response>`;
      const form = new URLSearchParams({
        From: env.TWILIO_FROM_NUMBER,
        To: techE164,
        Twiml: twiml
      });
      const auth = btoa(`${env.TWILIO_ACCOUNT_SID}:${env.TWILIO_AUTH_TOKEN}`);
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: form.toString()
      });
      const out = await res.json().catch(() => ({}));
      if (!res.ok) {
        return Response.json({ ok: false, error: out?.message || 'Twilio masked call failed.' }, { status: 502 });
      }
      return Response.json({
        ok: true,
        bridged: true,
        provider: 'Twilio',
        message: 'Masked bridge call started! Answer your phone to connect without sharing your personal number.'
      });
    }

    // Built-in Privacy-Safe Fallback when Cloud Telephony isn't attached yet:
    // Sends instant Web Push + Masked Chat ping to customer + alerts Owner Desk to bridge if offline
    const nowIso = new Date().toISOString();
    const relayMsg = `📍 ${tech.full_name} is nearby for ${booking.booking_code} and needs exact house/gate directions. Reply here or call Galaxy Reboot Support (+91 89185 52814).`;
    await env.DB.prepare(
      'INSERT INTO booking_messages (booking_id, booking_code, sender_role, sender_name, message, created_at) VALUES (?, ?, ?, ?, ?, ?)'
    )
      .bind(booking.id, booking.booking_code, 'technician', tech.full_name, relayMsg, nowIso)
      .run();

    try {
      await createAndSendNotification(env, {
        audience: 'customer',
        userId: booking.user_id || null,
        phone: booking.phone,
        orderCode: booking.booking_code,
        category: 'location_ping',
        title: `Technician Nearby • Need Exact Location (${booking.booking_code})`,
        body: `${tech.full_name} is outside/nearby and requested your landmark. Reply in Track Booking chat or call +91 89185 52814.`,
        linkUrl: '/#book',
        urgency: 'high'
      });
      await createAndSendNotification(env, {
        audience: 'owner',
        orderCode: booking.booking_code,
        category: 'call_relay_needed',
        title: `Location Relay Needed • ${booking.booking_code}`,
        body: `Tech ${tech.full_name} needs customer (${booking.customer_name}, ${booking.phone}) directions without sharing personal number.`,
        linkUrl: '/admin/?pane=bookings',
        urgency: 'high'
      });
    } catch {}

    return Response.json({
      ok: true,
      bridged: false,
      fallbackSent: true,
      message:
        'Virtual Number Bridge (Exotel/Twilio) is not configured yet—your number stays hidden! An instant "I am nearby / Send Landmark" Web Push alert & Owner Desk relay was sent.'
    });
  } catch (err) {
    return Response.json({ ok: false, error: err.message || 'Masked call failed.' }, { status: 500 });
  }
}
