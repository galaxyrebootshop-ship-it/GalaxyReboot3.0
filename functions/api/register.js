// functions/api/register.js
import {
  buildSessionCookie,
  createSession,
  ensureAuthTables,
  getOtpProviderStatus,
  hashPassword,
  issueOtpChallenge,
  normalizePhone,
  recordCustomerLoginEvent,
  verifyOtpChallenge
} from '../_lib/auth.js';
import { checkRateLimit, getClientIp } from '../_lib/rate-limit.js';

export async function onRequestPost({ request, env }) {
  try {
    await ensureAuthTables(env.DB);
    const rl = await checkRateLimit(env.DB, {
      scope: 'user_register',
      key: getClientIp(request),
      windowSeconds: 600,
      maxAttempts: 12
    });
    if (!rl.allowed) {
      return Response.json({ ok: false, error: 'Too many registration attempts. Please wait a few minutes.' }, { status: 429 });
    }
    const body = await request.json().catch(() => ({}));
    const name = String(body.name || '').trim();
    const phone = normalizePhone(body.phone);
    const email = String(body.email || '').trim();
    const password = String(body.password || '');
    const otp = String(body.otp || '').trim();

    if (!name) {
      return Response.json({ ok: false, error: 'Full name is required.' }, { status: 400 });
    }
    if (!phone || phone.length < 10) {
      return Response.json({ ok: false, error: 'Enter a valid 10-digit mobile number.' }, { status: 400 });
    }
    if (password.length < 6) {
      return Response.json({ ok: false, error: 'Password must be at least 6 characters.' }, { status: 400 });
    }

    const existing = await env.DB.prepare('SELECT id FROM users WHERE phone = ?').bind(phone).first();
    if (existing) {
      return Response.json(
        { ok: false, error: 'An account with this mobile number already exists. Please log in.' },
        { status: 409 }
      );
    }

    const otpStatus = getOtpProviderStatus(env);
    if (otpStatus.configured) {
      if (!otp) {
        const delivery = await issueOtpChallenge(env.DB, env, {
          phone,
          email,
          purpose: 'register'
        });
        return Response.json({
          ok: true,
          requiresOtp: true,
          purpose: 'register',
          channel: delivery.channel,
          maskedTarget: delivery.target,
          message: `6-digit OTP sent to ${delivery.target}`
        });
      }

      await verifyOtpChallenge(env.DB, { phone, purpose: 'register', code: otp });
    }

    const passwordHash = await hashPassword(password);
    const createdAt = new Date().toISOString();
    const phoneVerified = otpStatus.configured ? 1 : 0;

    const insertRes = await env.DB.prepare(
      'INSERT INTO users (name, phone, email, password_hash, phone_verified, last_login_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    )
      .bind(name, phone, email, passwordHash, phoneVerified, createdAt, createdAt)
      .run();

    const userId = insertRes.meta?.last_row_id;
    const { token } = await createSession(env.DB, userId);
    await recordCustomerLoginEvent(env.DB, request, {
      userId,
      name,
      phone,
      eventType: 'register',
      otpUsed: otpStatus.configured
    });

    return Response.json(
      {
        ok: true,
        user: {
          id: userId,
          name,
          phone,
          email,
          default_address: '',
          default_pincode: '',
          phone_verified: phoneVerified,
          last_login_at: createdAt,
          created_at: createdAt
        }
      },
      {
        status: 201,
        headers: { 'Set-Cookie': buildSessionCookie(request, token) }
      }
    );
  } catch (err) {
    return Response.json({ ok: false, error: err.message || 'Could not create account.' }, { status: 400 });
  }
}
