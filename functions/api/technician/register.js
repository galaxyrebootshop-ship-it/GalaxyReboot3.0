// functions/api/technician/register.js
import {
  ensureAuthTables,
  getOtpProviderStatus,
  issueOtpChallenge,
  verifyOtpChallenge
} from '../../_lib/auth.js';
import { createAndSendNotification } from '../../_lib/notifications.js';
import {
  buildTechnicianSessionCookie,
  createTechnicianSession,
  ensureTechnicianTables,
  hashPassword,
  normalizePhone,
  sanitizeTechnicianRow
} from '../../_lib/technician-auth.js';
import {
  detectDistrictFromPincode,
  getToolkitConfig,
  normalizePincodeList
} from '../../_lib/technician-kits.js';

export async function onRequestPost({ request, env }) {
  try {
    await ensureAuthTables(env.DB);
    await ensureTechnicianTables(env.DB);

    const body = await request.json().catch(() => ({}));
    const fullName = String(body.full_name || '').trim().slice(0, 80);
    const phone = normalizePhone(body.phone);
    const email = String(body.email || '').trim().slice(0, 120);
    const primaryPincode = String(body.primary_pincode || '').replace(/\D/g, '').slice(0, 6);
    const detectedDistrict = detectDistrictFromPincode(primaryPincode);
    const district = String(body.district || detectedDistrict || 'Nadia').trim().slice(0, 60);
    const baseArea = String(body.base_area || '').trim().slice(0, 80);
    const servicePincodesArr = normalizePincodeList(
      `${primaryPincode} ${String(body.service_pincodes || '')}`
    );
    const servicePincodes = servicePincodesArr.join(', ');
    const districtWide = body.district_wide ? 1 : 0;
    const address = String(body.address || '').trim().slice(0, 260);
    const qualification = String(body.qualification || '').trim().slice(0, 120);
    const experienceYears = Math.max(0, Math.min(50, Math.round(Number(body.experience_years || 0))));
    const skills = Array.isArray(body.skills)
      ? body.skills.map((s) => String(s || '').trim().slice(0, 60)).filter(Boolean).slice(0, 12)
      : [];
    const toolMode = body.tool_mode === 'kit_hybrid' ? 'kit_hybrid' : 'own_tools';
    const payoutCycle = body.payout_cycle === 'Monthly' ? 'Monthly' : 'Weekly';
    const upiId = String(body.upi_id || '').trim().slice(0, 80);
    const profilePhotoDocId = Number(body.profile_photo_doc_id) || null;
    const certificateDocId = Number(body.certificate_doc_id) || null;
    const idProofDocId = Number(body.id_proof_doc_id) || null;
    const password = String(body.password || '');
    const otp = String(body.otp || '').trim();

    if (!fullName || !qualification) {
      return Response.json(
        { ok: false, error: 'Full name and repair certificate / qualification are required.' },
        { status: 400 }
      );
    }
    if (!phone || phone.length < 10) {
      return Response.json({ ok: false, error: 'Enter a valid 10-digit mobile number.' }, { status: 400 });
    }
    if (!/^\d{6}$/.test(primaryPincode) || !baseArea || !address) {
      return Response.json(
        { ok: false, error: 'Enter your 6-digit PIN code, base area/town, and full address.' },
        { status: 400 }
      );
    }
    if (!profilePhotoDocId || !certificateDocId || !idProofDocId) {
      return Response.json(
        { ok: false, error: 'Please upload your Profile Photo, Repair Certificate, and Photo ID proof.' },
        { status: 400 }
      );
    }
    if (password.length < 6) {
      return Response.json({ ok: false, error: 'Password must be at least 6 characters.' }, { status: 400 });
    }

    const existing = await env.DB.prepare('SELECT id FROM technicians WHERE phone = ?').bind(phone).first();
    if (existing) {
      return Response.json(
        { ok: false, error: 'A technician account with this mobile number already exists. Please log in.' },
        { status: 409 }
      );
    }

    const otpStatus = getOtpProviderStatus(env);
    if (otpStatus.configured) {
      if (!otp) {
        const delivery = await issueOtpChallenge(env.DB, env, {
          phone,
          email,
          purpose: 'tech_register'
        });
        return Response.json({
          ok: true,
          requiresOtp: true,
          purpose: 'tech_register',
          channel: delivery.channel,
          maskedTarget: delivery.target,
          message: `6-digit OTP sent to ${delivery.target}`
        });
      }
      await verifyOtpChallenge(env.DB, { phone, purpose: 'tech_register', code: otp });
    }

    const kitCfg = await getToolkitConfig(env.DB);
    let kitPackageName = '';
    let kitTotalAmount = 0;
    let kitUpfrontPct = kitCfg.upfront_pct || 75;
    let kitUpfrontAmount = 0;
    let kitBalanceDue = 0;
    let kitPaymentStatus = 'Not Needed';

    if (toolMode === 'kit_hybrid') {
      kitPackageName = kitCfg.package_name;
      kitTotalAmount = Number(kitCfg.price || 0);
      kitUpfrontAmount = Number(kitCfg.upfront_amount || 0);
      kitBalanceDue = Math.max(0, kitTotalAmount - kitUpfrontAmount);
      kitPaymentStatus =
        kitTotalAmount > 0
          ? `Awaiting ${kitUpfrontPct}% Prepaid (₹${kitUpfrontAmount})`
          : 'Awaiting Kit Price Confirmation from Owner';
    }

    const passwordHash = await hashPassword(password);
    const createdAt = new Date().toISOString();
    const phoneVerified = otpStatus.configured ? 1 : 0;

    const insertRes = await env.DB.prepare(
      `INSERT INTO technicians (
        full_name, phone, email, district, base_area, primary_pincode, service_pincodes, district_wide,
        address, qualification, experience_years, skills_json, tool_mode, kit_package_name,
        kit_total_amount, kit_upfront_pct, kit_upfront_amount, kit_upfront_paid, kit_balance_due,
        kit_payment_status, payout_cycle, upi_id, profile_photo_doc_id, certificate_doc_id, id_proof_doc_id,
        password_hash, commission_pct, status, available_now, phone_verified, last_login_at, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?, ?, 25, 'Pending', 1, ?, ?, ?)`
    )
      .bind(
        fullName,
        phone,
        email,
        district,
        baseArea,
        primaryPincode,
        servicePincodes,
        districtWide,
        address,
        qualification,
        experienceYears,
        JSON.stringify(skills),
        toolMode,
        kitPackageName,
        kitTotalAmount,
        kitUpfrontPct,
        kitUpfrontAmount,
        kitBalanceDue,
        kitPaymentStatus,
        payoutCycle,
        upiId,
        profilePhotoDocId,
        certificateDocId,
        idProofDocId,
        passwordHash,
        phoneVerified,
        createdAt,
        createdAt
      )
      .run();

    const technicianId = Number(insertRes.meta?.last_row_id || 0);
    for (const docId of [profilePhotoDocId, certificateDocId, idProofDocId]) {
      if (docId) {
        await env.DB.prepare('UPDATE technician_docs SET technician_id = ? WHERE id = ? AND technician_id = 0')
          .bind(technicianId, docId)
          .run();
      }
    }

    const row = await env.DB.prepare('SELECT * FROM technicians WHERE id = ?').bind(technicianId).first();
    const { token } = await createTechnicianSession(env.DB, technicianId);

    try {
      await createAndSendNotification(env, {
        audience: 'owner',
        category: 'technician_signup',
        title: `New Technician Signup: ${fullName} (${district})`,
        body: `PIN ${primaryPincode} • ${qualification} • ${toolMode === 'kit_hybrid' ? 'Requested Toolkit (75%/25%)' : 'Own Tools'}. Open Owner Studio to verify docs.`,
        linkUrl: '/admin/?pane=technicians',
        urgency: 'high'
      });
    } catch {}

    return Response.json(
      { ok: true, technician: sanitizeTechnicianRow(row) },
      {
        status: 201,
        headers: { 'Set-Cookie': buildTechnicianSessionCookie(request, token) }
      }
    );
  } catch (err) {
    return Response.json({ ok: false, error: err.message || 'Could not register technician.' }, { status: 400 });
  }
}
