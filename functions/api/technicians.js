// functions/api/technicians.js
// Owner-only management API for Certified Technicians, Hybrid Toolkit Config & Deductions,
// Internal Supply Shop CRUD, Service Waitlist, and Booking Dispatch / Cash Remittance / Payouts.
import { createAndSendNotification } from '../_lib/notifications.js';
import { isOwnerApiAuthorized } from '../_lib/owner-auth.js';
import { ensureTechnicianTables, sanitizeTechnicianRow } from '../_lib/technician-auth.js';
import { getToolkitConfig, saveToolkitConfig } from '../_lib/technician-kits.js';

export async function onRequestGet({ request, env }) {
  if (!(await isOwnerApiAuthorized(request, env))) {
    return Response.json({ ok: false, error: 'Owner authorization required.' }, { status: 401 });
  }

  try {
    await ensureTechnicianTables(env.DB);
    const [
      toolkit,
      { results: techRows },
      { results: jobRows },
      { results: quoteRows },
      { results: supplyItems },
      { results: supplyOrders },
      { results: waitlist }
    ] = await Promise.all([
      getToolkitConfig(env.DB),
      env.DB.prepare('SELECT * FROM technicians ORDER BY id DESC').all(),
      env.DB.prepare('SELECT * FROM bookings WHERE assigned_technician_id IS NOT NULL ORDER BY id DESC LIMIT 300').all(),
      env.DB.prepare('SELECT * FROM booking_quotes ORDER BY id DESC LIMIT 300').all(),
      env.DB.prepare('SELECT * FROM technician_supply_items ORDER BY id DESC').all(),
      env.DB.prepare('SELECT * FROM technician_supply_orders ORDER BY id DESC LIMIT 200').all(),
      env.DB.prepare('SELECT * FROM service_waitlist ORDER BY id DESC LIMIT 100').all()
    ]);

    const jobStats = new Map();
    for (const j of jobRows || []) {
      const cur = jobStats.get(j.assigned_technician_id) || {
        total: 0,
        completed: 0,
        gross: 0,
        netEarned: 0,
        unpaidNet: 0,
        cashToRemit: 0
      };
      cur.total += 1;
      if (j.dispatch_status === 'Completed' || j.status === 'Completed') {
        cur.completed += 1;
        cur.gross += Number(j.service_amount || 0);
        cur.netEarned += Number(j.technician_net_payout || 0);
        if (j.payout_status !== 'Paid' && j.payout_status !== 'Cancelled') {
          cur.unpaidNet += Number(j.technician_net_payout || 0);
        }
        if (
          j.payment_mode === 'Cash at Doorstep' &&
          j.cash_remit_status !== 'Remitted' &&
          j.cash_remit_status !== 'Not Applicable'
        ) {
          cur.cashToRemit += Number(j.service_amount || 0);
        }
      }
      jobStats.set(j.assigned_technician_id, cur);
    }

    const technicians = (techRows || []).map((row) => ({
      ...sanitizeTechnicianRow(row),
      stats: jobStats.get(row.id) || {
        total: 0,
        completed: 0,
        gross: 0,
        netEarned: 0,
        unpaidNet: 0,
        cashToRemit: 0
      }
    }));

    return Response.json({
      ok: true,
      toolkit,
      technicians,
      techJobs: jobRows || [],
      techQuotes: quoteRows || [],
      supplyItems: supplyItems || [],
      supplyOrders: (supplyOrders || []).map((o) => {
        let items = [];
        try {
          items = JSON.parse(o.items_json || '[]');
        } catch {}
        return { ...o, items };
      }),
      waitlist: waitlist || [],
      callBridgeConfigured: Boolean(
        (env.EXOTEL_SID && env.EXOTEL_TOKEN && env.EXOTEL_CALLER_ID) ||
          (env.TWILIO_ACCOUNT_SID && env.TWILIO_AUTH_TOKEN && env.TWILIO_FROM_NUMBER)
      )
    });
  } catch (err) {
    return Response.json({ ok: false, error: err.message || 'Could not load technicians.' }, { status: 500 });
  }
}

export async function onRequestPut({ request, env }) {
  if (!(await isOwnerApiAuthorized(request, env))) {
    return Response.json({ ok: false, error: 'Owner authorization required.' }, { status: 401 });
  }

  try {
    await ensureTechnicianTables(env.DB);
    const data = await request.json().catch(() => ({}));
    const action = String(data.action || 'update_technician').trim();

    if (action === 'update_toolkit_config') {
      const updatedKit = await saveToolkitConfig(env.DB, {
        package_name: data.package_name,
        price: data.price,
        price_note: data.price_note,
        upfront_pct: data.upfront_pct,
        image_url: data.image_url,
        contents: data.contents
      });
      return Response.json({ ok: true, toolkit: updatedKit });
    }

    if (action === 'update_technician') {
      const id = Number(data.id);
      if (!id) return Response.json({ ok: false, error: 'Missing technician id.' }, { status: 400 });

      const existing = await env.DB.prepare('SELECT * FROM technicians WHERE id = ?').bind(id).first();
      if (!existing) return Response.json({ ok: false, error: 'Technician not found.' }, { status: 404 });

      const status = ['Pending', 'Approved', 'Suspended'].includes(data.status) ? data.status : existing.status;
      const commissionPct = Math.min(50, Math.max(0, Math.round(Number(data.commission_pct ?? existing.commission_pct ?? 20))));
      const payoutCycle = data.payout_cycle === 'Monthly' ? 'Monthly' : 'Weekly';
      const kitTracking = String(data.kit_tracking_code ?? existing.kit_tracking_code ?? '').trim().slice(0, 80);
      const kitPaymentStatus = String(data.kit_payment_status ?? existing.kit_payment_status ?? '').trim().slice(0, 80);
      const kitBalanceDue =
        data.kit_balance_due !== undefined
          ? Math.max(0, Math.round(Number(data.kit_balance_due)))
          : Number(existing.kit_balance_due || 0);
      const kitTotalAmount =
        data.kit_total_amount !== undefined
          ? Math.max(0, Math.round(Number(data.kit_total_amount)))
          : Number(existing.kit_total_amount || 0);
      const kitUpfrontAmount =
        data.kit_total_amount !== undefined
          ? Math.round((kitTotalAmount * Number(existing.kit_upfront_pct || 75)) / 100)
          : Number(existing.kit_upfront_amount || 0);

      await env.DB.prepare(
        `UPDATE technicians
         SET status = ?, commission_pct = ?, payout_cycle = ?, kit_tracking_code = ?,
             kit_payment_status = ?, kit_balance_due = ?, kit_total_amount = ?, kit_upfront_amount = ?
         WHERE id = ?`
      )
        .bind(
          status,
          commissionPct,
          payoutCycle,
          kitTracking,
          kitPaymentStatus,
          kitBalanceDue,
          kitTotalAmount,
          kitUpfrontAmount,
          id
        )
        .run();

      if (existing.status !== status) {
        try {
          await createAndSendNotification(env, {
            audience: 'technician',
            userId: id,
            category: 'tech_status',
            title:
              status === 'Approved'
                ? 'Account Approved! Start Taking Jobs 🎉'
                : `Technician Account Status: ${status}`,
            body:
              status === 'Approved'
                ? 'Your certificate and ID are verified. Nearby West Bengal service bookings are now unlocked!'
                : 'Contact Galaxy Reboot Owner Studio if you have questions about your partner account.',
            linkUrl: '/technician/'
          });
        } catch {}
      }

      return Response.json({ ok: true });
    }

    if (action === 'assign_booking') {
      const bookingId = Number(data.booking_id);
      const techId = Number(data.technician_id);
      if (!bookingId || !techId) {
        return Response.json({ ok: false, error: 'Select both booking and technician.' }, { status: 400 });
      }
      const [booking, tech] = await Promise.all([
        env.DB.prepare('SELECT * FROM bookings WHERE id = ?').bind(bookingId).first(),
        env.DB.prepare('SELECT * FROM technicians WHERE id = ?').bind(techId).first()
      ]);
      if (!booking || !tech) {
        return Response.json({ ok: false, error: 'Booking or technician not found.' }, { status: 404 });
      }

      await env.DB.prepare(
        `UPDATE bookings
         SET assigned_technician_id = ?, assigned_technician_name = ?, dispatch_status = 'Assigned',
             status = 'Scheduled', commission_pct = ?, payout_cycle = ?
         WHERE id = ?`
      )
        .bind(tech.id, tech.full_name, tech.commission_pct, tech.payout_cycle, bookingId)
        .run();

      try {
        await createAndSendNotification(env, {
          audience: 'technician',
          userId: tech.id,
          orderCode: booking.booking_code,
          category: 'job_assigned',
          title: `New Job Assigned: ${booking.booking_code} (${booking.customer_pincode || booking.area})`,
          body: `${booking.device_type} — ${booking.service_needed}. Open Technician Portal to accept & view Start OTP prompt.`,
          linkUrl: '/technician/',
          urgency: 'high'
        });
        await createAndSendNotification(env, {
          audience: 'customer',
          userId: booking.user_id || null,
          phone: booking.phone,
          orderCode: booking.booking_code,
          category: 'booking_update',
          title: `Technician Assigned: ${tech.full_name}`,
          body: `${tech.full_name} is assigned to ${booking.booking_code}. Share your 4-digit Start OTP only when they arrive.`,
          linkUrl: '/#book'
        });
      } catch {}

      return Response.json({ ok: true });
    }

    if (action === 'update_job_settlement') {
      const bookingId = Number(data.booking_id);
      if (!bookingId) return Response.json({ ok: false, error: 'Missing booking_id.' }, { status: 400 });
      const existing = await env.DB.prepare('SELECT * FROM bookings WHERE id = ?').bind(bookingId).first();
      if (!existing) return Response.json({ ok: false, error: 'Booking not found.' }, { status: 404 });

      const cashRemitStatus = ['Not Applicable', 'Pending Remit', 'Submitted for Verification', 'Remitted'].includes(
        data.cash_remit_status
      )
        ? data.cash_remit_status
        : existing.cash_remit_status;
      const payoutStatus = ['Pending', 'Ready', 'Paid', 'Cancelled'].includes(data.payout_status)
        ? data.payout_status
        : existing.payout_status;
      const payoutRef = String(data.payout_ref ?? existing.payout_ref ?? '').trim().slice(0, 120);
      const cashRemitted = cashRemitStatus === 'Remitted' ? Number(existing.service_amount || 0) : existing.cash_remitted;
      const paidAt = payoutStatus === 'Paid' ? new Date().toISOString() : existing.paid_at || '';

      await env.DB.prepare(
        `UPDATE bookings
         SET cash_remit_status = ?, cash_remitted = ?, payout_status = ?, payout_ref = ?, paid_at = ?
         WHERE id = ?`
      )
        .bind(cashRemitStatus, cashRemitted, payoutStatus, payoutRef, paidAt, bookingId)
        .run();

      if (payoutStatus === 'Paid' && existing.assigned_technician_id && existing.payout_status !== 'Paid') {
        try {
          await createAndSendNotification(env, {
            audience: 'technician',
            userId: existing.assigned_technician_id,
            orderCode: existing.booking_code,
            category: 'tech_payout',
            title: `Payout Sent: ₹${Number(existing.technician_net_payout || 0)} (${existing.booking_code})`,
            body: `Paid via UPI/Transfer${payoutRef ? ` (Ref: ${payoutRef})` : ''}.`,
            linkUrl: '/technician/'
          });
        } catch {}
      }

      return Response.json({ ok: true });
    }

    if (action === 'update_quote_settlement') {
      const quoteId = Number(data.quote_id);
      if (!quoteId) return Response.json({ ok: false, error: 'Missing quote_id.' }, { status: 400 });
      const cashRemitStatus = ['Not Applicable', 'Pending Remit', 'Submitted for Verification', 'Remitted'].includes(
        data.cash_remit_status
      )
        ? data.cash_remit_status
        : 'Not Applicable';
      const payoutStatus = ['Pending', 'Ready', 'Paid', 'Cancelled'].includes(data.payout_status)
        ? data.payout_status
        : 'Ready';

      await env.DB.prepare(
        'UPDATE booking_quotes SET cash_remit_status = ?, payout_status = ? WHERE id = ?'
      )
        .bind(cashRemitStatus, payoutStatus, quoteId)
        .run();
      return Response.json({ ok: true });
    }

    if (action === 'save_supply_item') {
      const id = Number(data.id || 0);
      const name = String(data.name || '').trim().slice(0, 100);
      const category = String(data.category || 'Consumables').trim().slice(0, 50);
      const price = Math.max(1, Math.round(Number(data.price || 0)));
      const stock = Math.max(0, Math.round(Number(data.stock ?? 10)));
      const unitLabel = String(data.unit_label || '').trim().slice(0, 50);
      const description = String(data.description || '').trim().slice(0, 300);
      const active = data.active === false || Number(data.active) === 0 ? 0 : 1;

      if (!name || price <= 0) {
        return Response.json({ ok: false, error: 'Supply item name and valid price are required.' }, { status: 400 });
      }

      if (id > 0) {
        await env.DB.prepare(
          `UPDATE technician_supply_items
           SET name = ?, category = ?, price = ?, stock = ?, unit_label = ?, description = ?, active = ?
           WHERE id = ?`
        )
          .bind(name, category, price, stock, unitLabel, description, active, id)
          .run();
      } else {
        await env.DB.prepare(
          `INSERT INTO technician_supply_items (name, category, price, stock, unit_label, image_url, description, active, created_at)
           VALUES (?, ?, ?, ?, ?, '', ?, ?, ?)`
        )
          .bind(name, category, price, stock, unitLabel, description, active, new Date().toISOString())
          .run();
      }
      return Response.json({ ok: true });
    }

    if (action === 'update_supply_order') {
      const id = Number(data.id);
      if (!id) return Response.json({ ok: false, error: 'Missing supply order id.' }, { status: 400 });
      const fulfillmentStatus = ['New', 'Packed', 'Shipped', 'Delivered', 'Cancelled'].includes(data.fulfillment_status)
        ? data.fulfillment_status
        : 'New';
      const paymentStatus = String(data.payment_status || 'Settled').trim().slice(0, 60);
      const trackingCode = String(data.tracking_code || '').trim().slice(0, 80);

      await env.DB.prepare(
        'UPDATE technician_supply_orders SET fulfillment_status = ?, payment_status = ?, tracking_code = ? WHERE id = ?'
      )
        .bind(fulfillmentStatus, paymentStatus, trackingCode, id)
        .run();

      return Response.json({ ok: true });
    }

    return Response.json({ ok: false, error: 'Unknown technician management action.' }, { status: 400 });
  } catch (err) {
    return Response.json({ ok: false, error: err.message || 'Could not update technician data.' }, { status: 400 });
  }
}
