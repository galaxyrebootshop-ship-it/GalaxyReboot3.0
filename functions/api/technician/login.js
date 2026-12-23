// functions/api/technician/login.js
import {
  ensureAuthTables,
  getOtpProviderStatus,
  issueOtpChallenge,
  verifyOtpChallenge
} from '../../_lib/auth.js';
import { checkRateLimit, getClientIp } from '../../_lib/rate-limit.js';
import {
  buildTechnicianSessionCookie,
  createTechnicianSession,
  ensureTechnicianTables,
  normalizePhone,
  sanitizeTechnicianRow,
  verifyPassword
} from '../../_lib/technician-auth.js';

export async function onRequestPost({ request, env }) {
  try {
    await ensureAuthTables(env.DB);
    await ensureTechnicianTables(env.DB);

    const body = await request.json().catch(() => ({}));
    const phone = normalizePhone(body.phone);
    const password = String(body.password || '');
    const otp = String(body.otp || '').trim();

    if (!phone || phone.length < 10) {
      return Response.json({ ok: false, error: 'Enter a valid 10-digit mobile number.' }, { status: 400 });
    }
    const rl = await checkRateLimit(env.DB, `tech_login:${getClientIp(request)}:${phone}`, 12, 15 * 60 * 1000);
    if (!rl.allowed) {
      return Response.json(
        { ok: false, error: `Too many login attempts. Try again in ${rl.retryAfterSec}s.` },
        { status: 429 }
      );
    }
    if (!password) {
      return Response.json({ ok: false, error: 'Password is required.' }, { status: 400 });
    }

    const row = await env.DB.prepare('SELECT * FROM technicians WHERE phone = ?').bind(phone).first();
    if (!row || !(await verifyPassword(password, row.password_hash))) {
      return Response.json({ ok: false, error: 'Invalid mobile number or password.' }, { status: 401 });
    }
    if (row.status === 'Suspended') {
      return Response.json(
        { ok: false, error: 'This technician account is suspended. Contact Galaxy Reboot.' },
        { status: 403 }
      );
    }

    const otpStatus = getOtpProviderStatus(env);
    if (otpStatus.configured) {
      if (!otp) {
        const delivery = await issueOtpChallenge(env.DB, env, {
          phone,
          email: row.email || '',
          purpose: 'tech_login'
        });
        return Response.json({
          ok: true,
          requiresOtp: true,
          purpose: 'tech_login',
          channel: delivery.channel,
          maskedTarget: delivery.target,
          message: `6-digit OTP sent to ${delivery.target}`
        });
      }
      await verifyOtpChallenge(env.DB, { phone, purpose: 'tech_login', code: otp });
    }

    const nowIso = new Date().toISOString();
    await env.DB.prepare(
      'UPDATE technicians SET last_login_at = ?, phone_verified = CASE WHEN ? = 1 THEN 1 ELSE phone_verified END WHERE id = ?'
    )
      .bind(nowIso, otpStatus.configured ? 1 : 0, row.id)
      .run();

    const { token } = await createTechnicianSession(env.DB, row.id);
    const updatedRow = await env.DB.prepare('SELECT * FROM technicians WHERE id = ?').bind(row.id).first();

    return Response.json(
      { ok: true, technician: sanitizeTechnicianRow(updatedRow) },
      {
        status: 200,
        headers: { 'Set-Cookie': buildTechnicianSessionCookie(request, token) }
      }
    );
  } catch (err) {
    return Response.json({ ok: false, error: err.message || 'Could not log in.' }, { status: 400 });
  }
}
