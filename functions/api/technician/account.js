// functions/api/technician/account.js
// Technician dashboard state, performance metrics, supplemental quotes, catalog parts lookup, and profile updates.
import { ensureProductsTableAndColumns } from '../../_lib/product-schema.js';
import {
  ensureTechnicianTables,
  getSessionTechnician,
  technicianMatchesLocation
} from '../../_lib/technician-auth.js';
import {
  detectDistrictFromPincode,
  getToolkitConfig,
  normalizePincodeList
} from '../../_lib/technician-kits.js';

function maskPhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (digits.length < 4) return '******';
  return `******${digits.slice(-4)}`;
}

function sanitizeQuoteForTechnician(q) {
  // Never expose follow_up_start_otp or follow_up_complete_otp until verified
  return {
    id: q.id,
    quote_code: q.quote_code,
    booking_id: q.booking_id,
    booking_code: q.booking_code,
    product_id: q.product_id || null,
    part_name: q.part_name,
    issue_note: q.issue_note || '',
    part_price: Number(q.part_price || 0),
    labor_price: Number(q.labor_price || 0),
    total_amount: Number(q.total_amount || 0),
    advance_paid: Number(q.advance_paid || 0),
    remaining_due: Math.max(0, Number(q.total_amount || 0) - Number(q.advance_paid || 0)),
    payment_mode: q.payment_mode,
    payment_status: q.payment_status,
    follow_up_date: q.follow_up_date || '',
    follow_up_started: Boolean(q.follow_up_started_at),
    cash_remit_status: q.cash_remit_status || 'Not Applicable',
    cash_remit_ref: q.cash_remit_ref || '',
    technician_net_payout: Number(q.technician_net_payout || 0),
    payout_status: q.payout_status || 'Pending',
    status: q.status,
    created_at: q.created_at
  };
}

function sanitizeJobForTechnician(b, quotes = []) {
  // Never expose start_otp, complete_otp, or customer raw phone number
  return {
    id: b.id,
    booking_code: b.booking_code,
    customer_name: b.customer_name,
    customer_phone_masked: maskPhone(b.phone),
    area: b.area,
    customer_pincode: b.customer_pincode || '',
    district: b.district || '',
    device_type: b.device_type,
    service_needed: b.service_needed,
    visit_mode: b.visit_mode,
    preferred_date: b.preferred_date || '',
    preferred_slot: b.preferred_slot || '',
    notes: b.notes || '',
    status: b.status || 'New',
    dispatch_status: b.dispatch_status || 'Unassigned',
    assigned_technician_id: b.assigned_technician_id || null,
    payment_mode: b.payment_mode || 'Online via Website',
    payment_status: b.payment_status || 'Pending',
    service_amount: Number(b.service_amount || 0),
    parts_amount: Number(b.parts_amount || 0),
    labor_amount: Number(b.labor_amount || 0),
    inspection_fee: Number(b.inspection_fee ?? 300),
    cash_remitted: Number(b.cash_remitted || 0),
    cash_remit_ref: b.cash_remit_ref || '',
    cash_remit_status: b.cash_remit_status || 'Not Applicable',
    commission_pct: Number(b.commission_pct ?? 25),
    commission_amount: Number(b.commission_amount || 0),
    technician_net_payout: Number(b.technician_net_payout || 0),
    payout_status: b.payout_status || 'Pending',
    payout_ref: b.payout_ref || '',
    payout_cycle: b.payout_cycle || 'Weekly',
    start_verified: Boolean(b.start_verified_at),
    start_verified_at: b.start_verified_at || '',
    completed_at: b.completed_at || '',
    paid_at: b.paid_at || '',
    created_at: b.created_at,
    quotes
  };
}

export async function onRequestGet({ request, env }) {
  try {
    await ensureTechnicianTables(env.DB);
    await ensureProductsTableAndColumns(env.DB);
    const toolkit = await getToolkitConfig(env.DB);
    const tech = await getSessionTechnician(request, env);
    if (!tech) {
      return Response.json({
        ok: true,
        authenticated: false,
        technician: null,
        toolkit,
        assignedJobs: [],
        nearbyOpenJobs: [],
        storeParts: [],
        performance: null
      });
    }

    const [
      { results: assignedRows },
      { results: openRows },
      { results: quoteRows },
      { results: supplyOrders },
      { results: storeParts }
    ] = await Promise.all([
      env.DB.prepare('SELECT * FROM bookings WHERE assigned_technician_id = ? ORDER BY id DESC LIMIT 200')
        .bind(tech.id)
        .all(),
      tech.status === 'Approved'
        ? env.DB.prepare(
            "SELECT * FROM bookings WHERE assigned_technician_id IS NULL AND status NOT IN ('Completed', 'Cancelled') AND visit_mode = 'Home Doorstep Visit' ORDER BY id DESC LIMIT 80"
          ).all()
        : Promise.resolve({ results: [] }),
      env.DB.prepare('SELECT * FROM booking_quotes WHERE technician_id = ? ORDER BY id DESC LIMIT 200')
        .bind(tech.id)
        .all(),
      env.DB.prepare('SELECT * FROM technician_supply_orders WHERE technician_id = ? ORDER BY id DESC LIMIT 50')
        .bind(tech.id)
        .all(),
      env.DB.prepare(
        'SELECT id, name, category, price, stock FROM products WHERE approved = 1 AND stock > 0 ORDER BY featured DESC, id DESC LIMIT 120'
      ).all()
    ]);

    const quotesByBooking = new Map();
    for (const q of quoteRows || []) {
      const arr = quotesByBooking.get(q.booking_id) || [];
      arr.push(sanitizeQuoteForTechnician(q));
      quotesByBooking.set(q.booking_id, arr);
    }

    const assignedJobs = (assignedRows || []).map((b) =>
      sanitizeJobForTechnician(b, quotesByBooking.get(b.id) || [])
    );
    const nearbyOpenJobs = (openRows || [])
      .filter((b) => technicianMatchesLocation(tech, b.customer_pincode, b.district || b.area))
      .map((b) => sanitizeJobForTechnician(b, []));

    let completedCount = 0;
    let activeCount = 0;
    let totalGross = 0;
    let totalEarned = 0;
    let unpaidPayout = 0;
    let cashPendingRemit = 0;

    for (const j of assignedJobs) {
      if (j.dispatch_status === 'Completed' || j.status === 'Completed') {
        completedCount += 1;
        totalGross += j.service_amount;
        totalEarned += j.technician_net_payout;
        if (j.payout_status !== 'Paid' && j.payout_status !== 'Cancelled') {
          unpaidPayout += j.technician_net_payout;
        }
        if (
          j.payment_mode === 'Cash at Doorstep' &&
          j.cash_remit_status !== 'Remitted' &&
          j.cash_remit_status !== 'Not Applicable'
        ) {
          cashPendingRemit += j.service_amount;
        }
      } else if (j.status !== 'Cancelled' && j.dispatch_status !== 'Cancelled') {
        activeCount += 1;
      }

      for (const q of j.quotes || []) {
        if (q.status === 'Completed') {
          totalGross += q.total_amount;
          totalEarned += q.technician_net_payout;
          if (q.payout_status !== 'Paid' && q.payout_status !== 'Cancelled') {
            unpaidPayout += q.technician_net_payout;
          }
          if (q.cash_remit_status === 'Pending Remit' || q.cash_remit_status === 'Submitted for Verification') {
            cashPendingRemit += q.remaining_due;
          }
        }
      }
    }

    const supplyDeductionsPending = (supplyOrders || [])
      .filter((o) => o.payment_mode === 'Deduct from Payouts' && o.payment_status !== 'Paid' && o.payment_status !== 'Settled')
      .reduce((sum, o) => sum + Number(o.total_amount || 0), 0);

    return Response.json({
      ok: true,
      authenticated: true,
      technician: tech,
      toolkit,
      assignedJobs,
      nearbyOpenJobs,
      storeParts: storeParts || [],
      performance: {
        completedCount,
        activeCount,
        totalGross,
        totalEarned,
        unpaidPayout,
        cashPendingRemit,
        kitBalanceDue: Number(tech.kit_balance_due || 0),
        supplyDeductionsPending
      }
    });
  } catch (err) {
    return Response.json({ ok: false, error: err.message || 'Could not load technician dashboard.' }, { status: 500 });
  }
}

export async function onRequestPut({ request, env }) {
  try {
    await ensureTechnicianTables(env.DB);
    const tech = await getSessionTechnician(request, env);
    if (!tech) {
      return Response.json({ ok: false, error: 'Please log in as a technician first.' }, { status: 401 });
    }
    if (tech.status === 'Suspended') {
      return Response.json({ ok: false, error: 'Your technician account is suspended.' }, { status: 403 });
    }

    const body = await request.json().catch(() => ({}));
    const email = String(body.email ?? tech.email ?? '').trim().slice(0, 120);
    const primaryPincode = String(body.primary_pincode ?? tech.primary_pincode ?? '')
      .replace(/\D/g, '')
      .slice(0, 6);
    if (primaryPincode && !/^\d{6}$/.test(primaryPincode)) {
      return Response.json({ ok: false, error: 'Primary PIN code must be 6 digits.' }, { status: 400 });
    }

    const district = String(body.district ?? tech.district ?? detectDistrictFromPincode(primaryPincode) ?? 'Nadia')
      .trim()
      .slice(0, 60);
    const baseArea = String(body.base_area ?? tech.base_area ?? '').trim().slice(0, 80);
    const servicePincodes = normalizePincodeList(
      `${primaryPincode} ${String(body.service_pincodes ?? tech.service_pincodes ?? '')}`
    ).join(', ');
    const districtWide = body.district_wide !== undefined ? (body.district_wide ? 1 : 0) : tech.district_wide;
    const address = String(body.address ?? tech.address ?? '').trim().slice(0, 260);
    const upiId = String(body.upi_id ?? tech.upi_id ?? '').trim().slice(0, 80);
    const payoutCycle = body.payout_cycle === 'Monthly' ? 'Monthly' : body.payout_cycle === 'Weekly' ? 'Weekly' : tech.payout_cycle;
    const availableNow = body.available_now !== undefined ? (body.available_now ? 1 : 0) : tech.available_now;

    await env.DB.prepare(
      `UPDATE technicians
       SET email = ?, district = ?, base_area = ?, primary_pincode = ?, service_pincodes = ?,
           district_wide = ?, address = ?, upi_id = ?, payout_cycle = ?, available_now = ?
       WHERE id = ?`
    )
      .bind(
        email,
        district,
        baseArea,
        primaryPincode,
        servicePincodes,
        districtWide,
        address,
        upiId,
        payoutCycle,
        availableNow,
        tech.id
      )
      .run();

    const updated = await getSessionTechnician(request, env);
    return Response.json({ ok: true, technician: updated });
  } catch (err) {
    return Response.json({ ok: false, error: err.message || 'Could not update profile.' }, { status: 500 });
  }
}
