// functions/api/reset-password.js
// Customer password reset verified via 6-digit OTP when SMS/Email OTP provider is configured.
import {
  ensureAuthTables,
  getOtpProviderStatus,
  hashPassword,
  issueOtpChallenge,
  normalizePhone,
  verifyOtpChallenge
} from '../_lib/auth.js';
import { checkRateLimit, getClientIp } from '../_lib/rate-limit.js';

export async function onRequestPost({ request, env }) {
  try {
    await ensureAuthTables(env.DB);
    const ip = getClientIp(request);
    const rl = await checkRateLimit(env.DB, `reset:${ip}`, 8, 15 * 60 * 1000);
    if (!rl.allowed) {
      return Response.json(
        { ok: false, error: `Too many reset attempts. Try again in ${rl.retryAfterSec}s.` },
        { status: 429 }
      );
    }

    const otpStatus = getOtpProviderStatus(env);
    if (!otpStatus.configured) {
      return Response.json(
        {
          ok: false,
          error:
            'Automatic OTP reset is not enabled yet on this server. Please contact Galaxy Reboot support at +91 89185 52814 to reset your password.'
        },
        { status: 400 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const phone = normalizePhone(body.phone);
    const otp = String(body.otp || '').trim();
    const newPassword = String(body.new_password || '');

    if (!phone || phone.length < 10) {
      return Response.json({ ok: false, error: 'Enter your registered 10-digit mobile number.' }, { status: 400 });
    }

    const user = await env.DB.prepare('SELECT id, email FROM users WHERE phone = ?')
      .bind(phone)
      .first();
    if (!user) {
      return Response.json({ ok: false, error: 'No account found for this mobile number.' }, { status: 404 });
    }

    if (!otp) {
      if (otpStatus.channel === 'email' && !user.email) {
        return Response.json(
          { ok: false, error: 'No email is registered on this account. Contact support on +91 89185 52814.' },
          { status: 400 }
        );
      }
      const delivery = await issueOtpChallenge(env.DB, env, {
        phone,
        email: user.email || '',
        purpose: 'reset'
      });
      return Response.json({
        ok: true,
        requiresOtp: true,
        message: `6-digit reset OTP sent to ${delivery.target}`
      });
    }

    if (newPassword.length < 6) {
      return Response.json({ ok: false, error: 'New password must be at least 6 characters.' }, { status: 400 });
    }

    await verifyOtpChallenge(env.DB, { phone, purpose: 'reset', code: otp });
    const nextHash = await hashPassword(newPassword);
    await env.DB.prepare('UPDATE users SET password_hash = ? WHERE id = ?')
      .bind(nextHash, user.id)
      .run();
    // Invalidate old sessions for safety
    await env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(user.id).run();

    return Response.json({ ok: true, message: 'Password updated! Please log in with your new password.' });
  } catch (err) {
    return Response.json({ ok: false, error: err.message || 'Could not reset password.' }, { status: 400 });
  }
}
