// functions/api/otp.js
import {
  ensureAuthTables,
  getOtpProviderStatus,
  issueOtpChallenge,
  normalizePhone
} from '../_lib/auth.js';

export async function onRequestPost({ request, env }) {
  try {
    await ensureAuthTables(env.DB);
    const otpStatus = getOtpProviderStatus(env);
    if (!otpStatus.configured) {
      return Response.json({ ok: false, error: 'OTP 2FA is not configured on this server.' }, { status: 400 });
    }

    const body = await request.json().catch(() => ({}));
    const phone = normalizePhone(body.phone);
    const purpose = body.purpose === 'register' ? 'register' : 'login';
    let email = String(body.email || '').trim();

    if (!phone || phone.length < 10) {
      return Response.json({ ok: false, error: 'Valid 10-digit mobile number required.' }, { status: 400 });
    }

    if (purpose === 'login') {
      const user = await env.DB.prepare('SELECT email FROM users WHERE phone = ?').bind(phone).first();
      if (!user) {
        return Response.json({ ok: false, error: 'Account not found.' }, { status: 404 });
      }
      email = user.email || email;
    }

    const delivery = await issueOtpChallenge(env.DB, env, { phone, email, purpose });
    return Response.json({
      ok: true,
      channel: delivery.channel,
      maskedTarget: delivery.target,
      message: `New 6-digit OTP sent to ${delivery.target}`
    });
  } catch (err) {
    return Response.json({ ok: false, error: err.message || 'Could not resend OTP.' }, { status: 400 });
  }
}
