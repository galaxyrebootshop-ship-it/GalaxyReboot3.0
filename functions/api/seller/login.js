// functions/api/seller/login.js
import {
  ensureAuthTables,
  getOtpProviderStatus,
  issueOtpChallenge,
  verifyOtpChallenge
} from '../../_lib/auth.js';
import {
  buildSellerSessionCookie,
  createSellerSession,
  ensureSellerTables,
  normalizePhone,
  verifyPassword
} from '../../_lib/seller-auth.js';
import { checkRateLimit, getClientIp } from '../../_lib/rate-limit.js';

export async function onRequestPost({ request, env }) {
  try {
    await ensureAuthTables(env.DB);
    await ensureSellerTables(env.DB);
    const rl = await checkRateLimit(env.DB, {
      scope: 'seller_login',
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

    const seller = await env.DB.prepare(
      `SELECT id, shop_name, owner_name, phone, email, area, address, pincode, upi_id, gst_number,
              password_hash, commission_pct, status, phone_verified, created_at
       FROM sellers WHERE phone = ?`
    )
      .bind(phone)
      .first();

    if (!seller || !(await verifyPassword(password, seller.password_hash))) {
      return Response.json({ ok: false, error: 'Invalid mobile number or password.' }, { status: 401 });
    }

    if (seller.status === 'Suspended') {
      return Response.json({ ok: false, error: 'This seller account is suspended. Contact Galaxy Reboot.' }, { status: 403 });
    }

    const otpStatus = getOtpProviderStatus(env);
    if (otpStatus.configured) {
      if (!otp) {
        const delivery = await issueOtpChallenge(env.DB, env, {
          phone,
          email: seller.email || '',
          purpose: 'seller_login'
        });
        return Response.json({
          ok: true,
          requiresOtp: true,
          purpose: 'seller_login',
          channel: delivery.channel,
          maskedTarget: delivery.target,
          message: `6-digit OTP sent to ${delivery.target}`
        });
      }
      await verifyOtpChallenge(env.DB, { phone, purpose: 'seller_login', code: otp });
    }

    const nowIso = new Date().toISOString();
    await env.DB.prepare(
      'UPDATE sellers SET last_login_at = ?, phone_verified = CASE WHEN ? = 1 THEN 1 ELSE phone_verified END WHERE id = ?'
    )
      .bind(nowIso, otpStatus.configured ? 1 : 0, seller.id)
      .run();

    const { token } = await createSellerSession(env.DB, seller.id);

    return Response.json(
      {
        ok: true,
        seller: {
          id: seller.id,
          shop_name: seller.shop_name,
          owner_name: seller.owner_name,
          phone: seller.phone,
          email: seller.email || '',
          area: seller.area || '',
          address: seller.address || '',
          pincode: seller.pincode || '',
          upi_id: seller.upi_id || '',
          gst_number: seller.gst_number || '',
          commission_pct: Number(seller.commission_pct ?? 8),
          status: seller.status || 'Pending',
          phone_verified: otpStatus.configured ? 1 : Number(seller.phone_verified || 0),
          last_login_at: nowIso,
          created_at: seller.created_at
        }
      },
      { headers: { 'Set-Cookie': buildSellerSessionCookie(request, token) } }
    );
  } catch (err) {
    return Response.json({ ok: false, error: err.message || 'Seller login failed.' }, { status: 400 });
  }
}
