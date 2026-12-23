// functions/api/technician/kit-order.js
// Hybrid Toolkit payment flow (75% Prepaid Deposit via Razorpay, 25% Post-Start deducted from payouts).
import { createAndSendNotification } from '../../_lib/notifications.js';
import { createRazorpayRemoteOrder, verifyRazorpaySignature } from '../../_lib/razorpay.js';
import { ensureTechnicianTables, getSessionTechnician } from '../../_lib/technician-auth.js';
import { getToolkitConfig } from '../../_lib/technician-kits.js';

export async function onRequestPost({ request, env }) {
  try {
    await ensureTechnicianTables(env.DB);
    const tech = await getSessionTechnician(request, env);
    if (!tech) {
      return Response.json({ ok: false, error: 'Please log in as a technician first.' }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const action = String(body.action || '').trim();

    if (action === 'select_kit') {
      const kitCfg = await getToolkitConfig(env.DB);
      const total = Number(kitCfg.price || 0);
      const upfrontPct = Number(kitCfg.upfront_pct || 75);
      const upfrontAmount = Math.round((total * upfrontPct) / 100);
      const balanceDue = Math.max(0, total - upfrontAmount);
      const statusText =
        total > 0
          ? `Awaiting ${upfrontPct}% Prepaid (₹${upfrontAmount})`
          : 'Awaiting Kit Price Confirmation from Owner';

      await env.DB.prepare(
        `UPDATE technicians
         SET tool_mode = 'kit_hybrid', kit_package_name = ?, kit_total_amount = ?,
             kit_upfront_pct = ?, kit_upfront_amount = ?, kit_balance_due = ?, kit_payment_status = ?
         WHERE id = ?`
      )
        .bind(kitCfg.package_name, total, upfrontPct, upfrontAmount, balanceDue, statusText, tech.id)
        .run();

      const updated = await getSessionTechnician(request, env);
      return Response.json({ ok: true, technician: updated });
    }

    if (action === 'create_razorpay_order') {
      const kitCfg = await getToolkitConfig(env.DB);
      const total = tech.kit_total_amount > 0 ? tech.kit_total_amount : Number(kitCfg.price || 0);
      const upfrontPct = tech.kit_total_amount > 0 ? tech.kit_upfront_pct : Number(kitCfg.upfront_pct || 75);
      const upfrontAmount = tech.kit_upfront_amount > 0 ? tech.kit_upfront_amount : Math.round((total * upfrontPct) / 100);
      const balanceDue = Math.max(0, total - upfrontAmount);

      if (total <= 0 || upfrontAmount <= 0) {
        return Response.json(
          { ok: false, error: 'Toolkit price has not been published yet by Galaxy Reboot Owner Studio.' },
          { status: 400 }
        );
      }
      if (tech.kit_upfront_paid >= upfrontAmount) {
        return Response.json({ ok: false, error: 'Your upfront toolkit deposit is already paid.' }, { status: 400 });
      }

      const rzpOrder = await createRazorpayRemoteOrder(env, {
        amountInRupees: upfrontAmount,
        receipt: `GR-KIT-${tech.id}-${Date.now()}`,
        notes: {
          technician_id: String(tech.id),
          technician_name: tech.full_name,
          purpose: 'technician_toolkit_upfront'
        }
      });

      await env.DB.prepare(
        `UPDATE technicians
         SET kit_package_name = ?, kit_total_amount = ?, kit_upfront_pct = ?, kit_upfront_amount = ?,
             kit_balance_due = ?, kit_razorpay_order_id = ?
         WHERE id = ?`
      )
        .bind(kitCfg.package_name, total, upfrontPct, upfrontAmount, balanceDue, rzpOrder.id, tech.id)
        .run();

      return Response.json({
        ok: true,
        order_id: rzpOrder.id,
        amount: rzpOrder.amount,
        currency: rzpOrder.currency,
        key_id: env.RAZORPAY_KEY_ID,
        upfront_amount: upfrontAmount
      });
    }

    if (action === 'verify_razorpay_payment') {
      const orderId = String(body.razorpay_order_id || '').trim();
      const paymentId = String(body.razorpay_payment_id || '').trim();
      const signature = String(body.razorpay_signature || '').trim();

      if (!orderId || !paymentId || !signature) {
        return Response.json({ ok: false, error: 'Missing payment verification fields.' }, { status: 400 });
      }

      const valid = await verifyRazorpaySignature(orderId, paymentId, signature, env.RAZORPAY_KEY_SECRET);
      if (!valid) {
        return Response.json({ ok: false, error: 'Invalid Razorpay signature.' }, { status: 400 });
      }

      const row = await env.DB.prepare(
        'SELECT kit_razorpay_order_id, kit_upfront_amount, kit_upfront_pct FROM technicians WHERE id = ?'
      )
        .bind(tech.id)
        .first();
      if (!row || row.kit_razorpay_order_id !== orderId) {
        return Response.json({ ok: false, error: 'Toolkit order mismatch.' }, { status: 400 });
      }

      const paidAmount = Number(row.kit_upfront_amount || 0);
      await env.DB.prepare(
        `UPDATE technicians
         SET kit_upfront_paid = ?, kit_razorpay_payment_id = ?,
             kit_payment_status = 'Upfront Paid — Dispatch Ready'
         WHERE id = ?`
      )
        .bind(paidAmount, paymentId, tech.id)
        .run();

      try {
        await createAndSendNotification(env, {
          audience: 'owner',
          category: 'kit_deposit_paid',
          title: `Toolkit ${row.kit_upfront_pct}% Deposit Paid • ${tech.full_name}`,
          body: `Paid ₹${paidAmount.toLocaleString('en-IN')} via Razorpay (${paymentId}). Ready to ship starter toolkit to PIN ${tech.primary_pincode}.`,
          linkUrl: '/admin/?pane=technicians',
          urgency: 'high'
        });
      } catch {}

      const updated = await getSessionTechnician(request, env);
      return Response.json({ ok: true, technician: updated });
    }

    return Response.json({ ok: false, error: 'Unknown kit action.' }, { status: 400 });
  } catch (err) {
    return Response.json({ ok: false, error: err.message || 'Kit order failed.' }, { status: err.status || 500 });
  }
}
