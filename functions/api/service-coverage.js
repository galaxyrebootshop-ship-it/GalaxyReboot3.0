// functions/api/service-coverage.js
// Live West Bengal & All-India PIN-code doorstep service availability checker + expansion waitlist.
import { normalizePhone } from '../_lib/auth.js';
import { createAndSendNotification } from '../_lib/notifications.js';
import { checkRateLimit, getClientIp } from '../_lib/rate-limit.js';
import { ensureTechnicianTables, findMatchingTechnicians } from '../_lib/technician-auth.js';
import {
  WEST_BENGAL_DISTRICTS,
  detectDistrictFromPincode,
  isCoreHubPincode,
  isWestBengalPincode
} from '../_lib/technician-kits.js';

export async function onRequestGet({ request, env }) {
  try {
    await ensureTechnicianTables(env.DB);
    const url = new URL(request.url);
    const pincode = String(url.searchParams.get('pincode') || '').replace(/\D/g, '').slice(0, 6);
    const requestedDistrict = String(url.searchParams.get('district') || '').trim();

    if (!pincode) {
      return Response.json({
        ok: true,
        districts: WEST_BENGAL_DISTRICTS
      });
    }

    if (!/^\d{6}$/.test(pincode)) {
      return Response.json({ ok: false, error: 'Enter a valid 6-digit PIN code.' }, { status: 400 });
    }

    const detectedDistrict = detectDistrictFromPincode(pincode);
    const district = requestedDistrict && requestedDistrict !== 'Auto Detect' ? requestedDistrict : detectedDistrict;
    const isHub = isCoreHubPincode(pincode);
    const isWB = isWestBengalPincode(pincode);
    const matchingTechs = await findMatchingTechnicians(env.DB, { pincode, district });

    const doorstepAvailable = isHub || matchingTechs.length > 0;
    const coverageType =
      matchingTechs.length > 0
        ? 'technician_network'
        : isHub
          ? 'core_hub'
          : 'courier_or_waitlist';

    let message = '';
    if (matchingTechs.length > 0) {
      message = `Doorstep Service Available in ${district} (PIN ${pincode}) • ${matchingTechs.length} certified technician${matchingTechs.length > 1 ? 's' : ''} active nearby.`;
    } else if (isHub) {
      message = `Doorstep Service Available in ${district} (PIN ${pincode}) via Galaxy Reboot Hub Team.`;
    } else if (isWB) {
      message = `No certified technician is active at PIN ${pincode} (${district}) yet. You can book Courier Lab Pick-Up now or join the PIN waitlist for instant launch alerts!`;
    } else {
      message = `Outside West Bengal (${pincode}) is currently served via Tracked Courier Lab Pick-Up. Join the expansion waitlist as we scale across India!`;
    }

    return Response.json({
      ok: true,
      pincode,
      district,
      isWestBengal: isWB,
      isCoreHub: isHub,
      doorstepAvailable,
      coverageType,
      nearbyTechniciansCount: matchingTechs.length,
      message
    });
  } catch (err) {
    return Response.json({ ok: false, error: err.message || 'Could not check PIN coverage.' }, { status: 500 });
  }
}

export async function onRequestPost({ request, env }) {
  try {
    await ensureTechnicianTables(env.DB);
    const rl = await checkRateLimit(env.DB, `waitlist:${getClientIp(request)}`, 6, 60 * 60 * 1000);
    if (!rl.allowed) {
      return Response.json(
        { ok: false, error: `Please wait ${rl.retryAfterSec}s before submitting again.` },
        { status: 429 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const customerName = String(body.customer_name || '').trim().slice(0, 80);
    const phone = normalizePhone(body.phone);
    const pincode = String(body.pincode || '').replace(/\D/g, '').slice(0, 6);
    const district = String(body.district || detectDistrictFromPincode(pincode) || '').trim().slice(0, 60);
    const serviceNeeded = String(body.service_needed || '').trim().slice(0, 140);

    if (!phone || !/^\d{6}$/.test(pincode)) {
      return Response.json({ ok: false, error: 'Enter a valid 10-digit mobile number and 6-digit PIN code.' }, { status: 400 });
    }

    await env.DB.prepare(
      `INSERT INTO service_waitlist (customer_name, phone, pincode, district, service_needed, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
      .bind(customerName, phone, pincode, district, serviceNeeded, new Date().toISOString())
      .run();

    try {
      await createAndSendNotification(env, {
        audience: 'owner',
        category: 'coverage_demand',
        title: `New Doorstep Waitlist Request • PIN ${pincode}`,
        body: `${district || 'India'} • ${customerName || 'Customer'} (${phone}) requested ${serviceNeeded || 'PC service'}. Recruit a technician in this PIN!`,
        linkUrl: '/admin/?pane=technicians'
      });
    } catch {}

    return Response.json({
      ok: true,
      message: `Added PIN ${pincode} (${district}) to our West Bengal / India launch waitlist. We will alert you as soon as a certified technician joins nearby!`
    });
  } catch (err) {
    return Response.json({ ok: false, error: err.message || 'Could not save waitlist request.' }, { status: 500 });
  }
}
