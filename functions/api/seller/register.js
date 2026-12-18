// functions/api/seller/register.js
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
  hashPassword,
  normalizePhone
} from '../../_lib/seller-auth.js';
import { checkRateLimit, getClientIp } from '../../_lib/rate-limit.js';

export async function onRequestPost({ request, env }) {
  try {
    await ensureAuthTables(env.DB);
    await ensureSellerTables(env.DB);
    const rl = await checkRateLimit(env.DB, {
      scope: 'seller_register',
      key: getClientIp(request),
      windowSeconds: 600,
      maxAttempts: 10
    });
    if (!rl.allowed) {
      return Response.json({ ok: false, error: 'Too many registration attempts. Please wait a few minutes.' }, { status: 429 });
    }

    const body = await request.json().catch(() => ({}));
    const shopName = String(body.shop_name || '').trim().slice(0, 80);
    const ownerName = String(body.owner_name || '').trim().slice(0, 80);
    const phone = normalizePhone(body.phone);
    const email = String(body.email || '').trim().slice(0, 120);
    const area = String(body.area || '').trim().slice(0, 80);
    const address = String(body.address || '').trim().slice(0, 260);
    const pincode = String(body.pincode || '').trim().slice(0, 6);
    const upiId = String(body.upi_id || '').trim().slice(0, 80);
    const gstNumber = String(body.gst_number || '').trim().toUpperCase().slice(0, 30);
    const password = String(body.password || '');
    const otp = String(body.otp || '').trim();

    if (!shopName || !ownerName) {
      return Response.json({ ok: false, error: 'Shop name and owner name are required.' }, { status: 400 });
    }
    if (!phone || phone.length < 10) {
      return Response.json({ ok: false, error: 'Enter a valid 10-digit mobile number.' }, { status: 400 });
    }
    if (!area || !address || !/^\d{6}$/.test(pincode)) {
      return Response.json({ ok: false, error: 'Enter your shop area, full address, and 6-digit PIN code.' }, { status: 400 });
    }
    if (password.length < 6) {
      return Response.json({ ok: false, error: 'Password must be at least 6 characters.' }, { status: 400 });
    }

    const existing = await env.DB.prepare('SELECT id FROM sellers WHERE phone = ?').bind(phone).first();
    if (existing) {
      return Response.json(
        { ok: false, error: 'A shop with this mobile number is already registered. Please log in.' },
        { status: 409 }
      );
    }

    const otpStatus = getOtpProviderStatus(env);
    if (otpStatus.configured) {
      if (!otp) {
        const delivery = await issueOtpChallenge(env.DB, env, {
          phone,
          email,
          purpose: 'seller_register'
        });
        return Response.json({
          ok: true,
          requiresOtp: true,
          purpose: 'seller_register',
          channel: delivery.channel,
          maskedTarget: delivery.target,
          message: `6-digit OTP sent to ${delivery.target}`
        });
      }
      await verifyOtpChallenge(env.DB, { phone, purpose: 'seller_register', code: otp });
    }

    const passwordHash = await hashPassword(password);
    const createdAt = new Date().toISOString();
    const phoneVerified = otpStatus.configured ? 1 : 0;

    const insertRes = await env.DB.prepare(
      `INSERT INTO sellers (
        shop_name, owner_name, phone, email, area, address, pincode, upi_id, gst_number,
        password_hash, commission_pct, status, phone_verified, last_login_at, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 8, 'Pending', ?, ?, ?)`
    )
      .bind(
        shopName,
        ownerName,
        phone,
        email,
        area,
        address,
        pincode,
        upiId,
        gstNumber,
        passwordHash,
        phoneVerified,
        createdAt,
        createdAt
      )
      .run();

    const sellerId = insertRes.meta?.last_row_id;
    const { token } = await createSellerSession(env.DB, sellerId);

    return Response.json(
      {
        ok: true,
        seller: {
          id: sellerId,
          shop_name: shopName,
          owner_name: ownerName,
          phone,
          email,
          area,
          address,
          pincode,
          upi_id: upiId,
          gst_number: gstNumber,
          commission_pct: 8,
          status: 'Pending',
          phone_verified: phoneVerified,
          created_at: createdAt
        }
      },
      {
        status: 201,
        headers: { 'Set-Cookie': buildSellerSessionCookie(request, token) }
      }
    );
  } catch (err) {
    return Response.json({ ok: false, error: err.message || 'Could not register shop.' }, { status: 400 });
  }
}
