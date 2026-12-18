// functions/api/login.js
import {
  buildSessionCookie,
  createSession,
  ensureAuthTables,
  getOtpProviderStatus,
  issueOtpChallenge,
  normalizePhone,
  recordCustomerLoginEvent,
  verifyOtpChallenge,
  verifyPassword
} from '../_lib/auth.js';
import { checkRateLimit, getClientIp } from '../_lib/rate-limit.js';

export async function onRequestPost({ request, env }) {
  try {
    await ensureAuthTables(env.DB);
    const rl = await checkRateLimit(env.DB, {
      scope: 'user_login',
      key: getClientIp(request),
      windowSeconds: 600,
      maxAttempts: 20
    });
    if (!rl.allowed) {
      return Response.json({ ok: false, error: 'Too many login attempts. Please wait a few minutes.' }, { status: 429 });
    }
    const body = await request.json().catch(() => ({}));
    const phone = normalizePhone(body.phone);
    const password = String(body.password || '');
    const otp = String(body.otp || '').trim();

    if (!phone || phone.length < 10) {
      return Response.json({ ok: false, error: 'Enter a valid 10-digit mobile number.' }, { status: 400 });
    }
    if (!password) {
      return Response.json({ ok: false, error: 'Password is required.' }, { status: 400 });
    }

    const user = await env.DB.prepare(
      'SELECT id, name, phone, email, default_address, default_pincode, password_hash, phone_verified, created_at FROM users WHERE phone = ?'
    )
      .bind(phone)
      .first();

    if (!user || !(await verifyPassword(password, user.password_hash))) {
      return Response.json({ ok: false, error: 'Invalid mobile number or password.' }, { status: 401 });
    }

    const otpStatus = getOtpProviderStatus(env);
    if (otpStatus.configured) {
      if (!otp) {
        const delivery = await issueOtpChallenge(env.DB, env, {
          phone,
          email: user.email || '',
          purpose: 'login'
        });
        return Response.json({
          ok: true,
          requiresOtp: true,
          purpose: 'login',
          channel: delivery.channel,
          maskedTarget: delivery.target,
          message: `6-digit OTP sent to ${delivery.target}`
        });
      }

      await verifyOtpChallenge(env.DB, { phone, purpose: 'login', code: otp });
    }

    const nowIso = new Date().toISOString();
    await env.DB.prepare(
      'UPDATE users SET last_login_at = ?, phone_verified = CASE WHEN ? = 1 THEN 1 ELSE phone_verified END WHERE id = ?'
    )
      .bind(nowIso, otpStatus.configured ? 1 : 0, user.id)
      .run();

    const { token } = await createSession(env.DB, user.id);
    await recordCustomerLoginEvent(env.DB, request, {
      userId: user.id,
      name: user.name,
      phone: user.phone,
      eventType: 'login',
      otpUsed: otpStatus.configured
    });

    return Response.json(
      {
        ok: true,
        user: {
          id: user.id,
          name: user.name,
          phone: user.phone,
          email: user.email || '',
          default_address: user.default_address || '',
          default_pincode: user.default_pincode || '',
          phone_verified: otpStatus.configured ? 1 : Number(user.phone_verified || 0),
          last_login_at: nowIso,
          created_at: user.created_at
        }
      },
      {
        headers: { 'Set-Cookie': buildSessionCookie(request, token) }
      }
    );
  } catch (err) {
    return Response.json({ ok: false, error: err.message || 'Login failed.' }, { status: 400 });
  }
}
