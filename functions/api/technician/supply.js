// functions/api/technician/supply.js
// Internal Technician Supply Shop API (reorder thermal paste, IPA cleaner, screwdriver sets, ESD tools & spares).
import { createAndSendNotification } from '../../_lib/notifications.js';
import { createRazorpayRemoteOrder, verifyRazorpaySignature } from '../../_lib/razorpay.js';
import { ensureTechnicianTables, getSessionTechnician } from '../../_lib/technician-auth.js';

export async function onRequestGet({ request, env }) {
  try {
    await ensureTechnicianTables(env.DB);
    const tech = await getSessionTechnician(request, env);
    if (!tech) {
      return Response.json({ ok: false, error: 'Technician login required.' }, { status: 401 });
    }

    const [{ results: items }, { results: orders }] = await Promise.all([
      env.DB.prepare('SELECT * FROM technician_supply_items WHERE active = 1 ORDER BY id ASC').all(),
      env.DB.prepare('SELECT * FROM technician_supply_orders WHERE technician_id = ? ORDER BY id DESC LIMIT 50')
        .bind(tech.id)
        .all()
    ]);

    return Response.json({
      ok: true,
      items: items || [],
      orders: (orders || []).map((o) => {
        let parsedItems = [];
        try {
          parsedItems = JSON.parse(o.items_json || '[]');
        } catch {}
        return { ...o, items: parsedItems };
      })
    });
  } catch (err) {
    return Response.json({ ok: false, error: err.message || 'Could not load supply shop.' }, { status: 500 });
  }
}

export async function onRequestPost({ request, env }) {
  try {
    await ensureTechnicianTables(env.DB);
    const tech = await getSessionTechnician(request, env);
    if (!tech) {
      return Response.json({ ok: false, error: 'Technician login required.' }, { status: 401 });
    }
    if (tech.status === 'Suspended') {
      return Response.json({ ok: false, error: 'Suspended accounts cannot place supply orders.' }, { status: 403 });
    }

    const body = await request.json().catch(() => ({}));
    const action = String(body.action || 'create_order').trim();

    if (action === 'verify_razorpay_payment') {
      const orderId = String(body.razorpay_order_id || '').trim();
      const paymentId = String(body.razorpay_payment_id || '').trim();
      const signature = String(body.razorpay_signature || '').trim();
      if (!orderId || !paymentId || !signature) {
        return Response.json({ ok: false, error: 'Missing payment verification fields.' }, { status: 400 });
      }
      const valid = await verifyRazorpaySignature(orderId, paymentId, signature, env.RAZORPAY_KEY_SECRET);
      if (!valid) {
        return Response.json({ ok: false, error: 'Invalid payment signature.' }, { status: 400 });
      }
      const row = await env.DB.prepare(
        'SELECT * FROM technician_supply_orders WHERE razorpay_order_id = ? AND technician_id = ?'
      )
        .bind(orderId, tech.id)
        .first();
      if (!row) {
        return Response.json({ ok: false, error: 'Supply order not found.' }, { status: 404 });
      }
      await env.DB.prepare(
        "UPDATE technician_supply_orders SET payment_status = 'Paid (Online)', razorpay_payment_id = ? WHERE id = ?"
      )
        .bind(paymentId, row.id)
        .run();

      return Response.json({ ok: true, order_code: row.order_code });
    }

    const rawItems = Array.isArray(body.items) ? body.items : [];
    if (!rawItems.length) {
      return Response.json({ ok: false, error: 'Select at least one tool or consumable to order.' }, { status: 400 });
    }

    const paymentMode =
      body.payment_mode === 'Online via Razorpay' ? 'Online via Razorpay' : 'Deduct from Payouts';
    const shippingAddress = String(body.shipping_address || `${tech.address}, ${tech.base_area}, PIN ${tech.primary_pincode}`)
      .trim()
      .slice(0, 260);

    const verifiedItems = [];
    let totalAmount = 0;

    for (const reqItem of rawItems) {
      const id = Number(reqItem.id);
      const qty = Math.max(1, Math.min(20, Math.round(Number(reqItem.qty || 1))));
      if (!id) continue;
      const dbItem = await env.DB.prepare(
        'SELECT id, name, price, stock, unit_label FROM technician_supply_items WHERE id = ? AND active = 1'
      )
        .bind(id)
        .first();
      if (!dbItem) {
        return Response.json({ ok: false, error: 'Selected supply item is no longer available.' }, { status: 400 });
      }
      if (Number(dbItem.stock) < qty) {
        return Response.json(
          { ok: false, error: `Only ${dbItem.stock} left in stock for ${dbItem.name}.` },
          { status: 400 }
        );
      }
      const lineTotal = Number(dbItem.price) * qty;
      totalAmount += lineTotal;
      verifiedItems.push({
        id: dbItem.id,
        name: dbItem.name,
        qty,
        unit_price: Number(dbItem.price),
        line_total: lineTotal
      });
    }

    if (!verifiedItems.length || totalAmount <= 0) {
      return Response.json({ ok: false, error: 'Supply order total must be greater than ₹0.' }, { status: 400 });
    }

    // Atomic stock decrement
    const decremented = [];
    for (const item of verifiedItems) {
      const upd = await env.DB.prepare(
        'UPDATE technician_supply_items SET stock = stock - ? WHERE id = ? AND stock >= ?'
      )
        .bind(item.qty, item.id, item.qty)
        .run();
      if (!upd.meta || upd.meta.changes === 0) {
        for (const prev of decremented) {
          await env.DB.prepare('UPDATE technician_supply_items SET stock = stock + ? WHERE id = ?')
            .bind(prev.qty, prev.id)
            .run();
        }
        return Response.json({ ok: false, error: `Stock changed for ${item.name}. Please retry.` }, { status: 409 });
      }
      decremented.push(item);
    }

    const orderCode = `GRS-${Math.floor(100000 + Math.random() * 900000)}`;
    const nowIso = new Date().toISOString();
    let rzpData = null;

    if (paymentMode === 'Online via Razorpay') {
      try {
        rzpData = await createRazorpayRemoteOrder(env, {
          amountInRupees: totalAmount,
          receipt: orderCode,
          notes: {
            supply_order_code: orderCode,
            technician_id: String(tech.id)
          }
        });
      } catch (err) {
        for (const prev of decremented) {
          await env.DB.prepare('UPDATE technician_supply_items SET stock = stock + ? WHERE id = ?')
            .bind(prev.qty, prev.id)
            .run();
        }
        throw err;
      }
    }

    await env.DB.prepare(
      `INSERT INTO technician_supply_orders (
        order_code, technician_id, technician_name, items_json, total_amount, payment_mode,
        payment_status, razorpay_order_id, fulfillment_status, shipping_address, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'New', ?, ?)`
    )
      .bind(
        orderCode,
        tech.id,
        tech.full_name,
        JSON.stringify(verifiedItems),
        totalAmount,
        paymentMode,
        paymentMode === 'Online via Razorpay' ? 'Awaiting Payment' : 'Pending Payout Deduction',
        rzpData?.id || '',
        shippingAddress,
        nowIso
      )
      .run();

    try {
      await createAndSendNotification(env, {
        audience: 'owner',
        orderCode,
        category: 'supply_order',
        title: `Tech Supply Order ${orderCode} • ₹${totalAmount}`,
        body: `${tech.full_name} ordered ${verifiedItems.map((i) => `${i.name} × ${i.qty}`).join(', ')} (${paymentMode}).`,
        linkUrl: '/admin/?pane=technicians',
        urgency: 'normal'
      });
    } catch {}

    return Response.json(
      {
        ok: true,
        order_code: orderCode,
        total_amount: totalAmount,
        payment_mode: paymentMode,
        razorpay: rzpData
          ? {
              order_id: rzpData.id,
              amount: rzpData.amount,
              currency: rzpData.currency,
              key_id: env.RAZORPAY_KEY_ID
            }
          : null
      },
      { status: 201 }
    );
  } catch (err) {
    return Response.json({ ok: false, error: err.message || 'Could not place supply order.' }, { status: err.status || 500 });
  }
}
