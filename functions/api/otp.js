// functions/api/otp.js
import {
  ensureAuthTables,
  getOtpProviderStatus,
  issueOtpChallenge,
  normalizePhone
} from '../_lib/auth.js';
import { checkRateLimit, getClientIp } from '../_lib/rate-limit.js';
import { ensureSellerTables } from '../_lib/seller-auth.js';

export async function onRequestPost({ request, env }) {
  try {
    await ensureAuthTables(env.DB);
    const rl = await checkRateLimit(env.DB, `otp:${getClientIp(request)}`, 8, 10 * 60 * 1000);
    if (!rl.allowed) {
      return Response.json(
        { ok: false, error: `Too many OTP requests. Please wait ${rl.retryAfterSec}s.` },
        { status: 429 }
      );
    }
    const otpStatus = getOtpProviderStatus(env);
    if (!otpStatus.configured) {
      return Response.json({ ok: false, error: 'OTP 2FA is not configured on this server.' }, { status: 400 });
    }

    const body = await request.json().catch(() => ({}));
    const phone = normalizePhone(body.phone);
    const allowedPurposes = ['login', 'register', 'seller_login', 'seller_register', 'reset'];
    const purpose = allowedPurposes.includes(body.purpose) ? body.purpose : 'login';
    let email = String(body.email || '').trim();

    if (!phone || phone.length < 10) {
      return Response.json({ ok: false, error: 'Valid 10-digit mobile number required.' }, { status: 400 });
    }

    if (purpose === 'login' || purpose === 'reset') {
      const user = await env.DB.prepare('SELECT email FROM users WHERE phone = ?').bind(phone).first();
      if (!user) return Response.json({ ok: false, error: 'Account not found.' }, { status: 404 });
      // Never fall back to attacker-supplied email on existing account login/reset
      email = user.email || '';
    } else if (purpose === 'seller_login') {
      await ensureSellerTables(env.DB);
      const seller = await env.DB.prepare('SELECT email FROM sellers WHERE phone = ?').bind(phone).first();
      if (!seller) return Response.json({ ok: false, error: 'Seller account not found.' }, { status: 404 });
      email = seller.email || '';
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
