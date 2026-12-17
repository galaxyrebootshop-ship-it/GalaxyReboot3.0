// functions/api/sellers.js
// Owner-only Shopkeepers & Commission Payouts management API.
import { isOwnerApiAuthorized } from '../_lib/owner-auth.js';
import { ensureProductsTableAndColumns } from '../_lib/product-schema.js';
import { ensureSellerTables } from '../_lib/seller-auth.js';

export async function onRequestGet({ request, env }) {
  if (!(await isOwnerApiAuthorized(request, env))) {
    return Response.json({ ok: false, error: 'Owner authorization required.' }, { status: 401 });
  }

  try {
    await ensureSellerTables(env.DB);
    await ensureProductsTableAndColumns(env.DB);

    const [{ results: sellers }, { results: products }, { results: payouts }] = await Promise.all([
      env.DB.prepare(
        `SELECT id, shop_name, owner_name, phone, email, area, address, pincode, upi_id,
                gst_number, commission_pct, status, phone_verified, last_login_at, created_at
         FROM sellers ORDER BY id DESC`
      ).all(),
      env.DB.prepare('SELECT seller_id, approved FROM products WHERE seller_id IS NOT NULL').all(),
      env.DB.prepare('SELECT * FROM seller_payouts ORDER BY id DESC LIMIT 300').all()
    ]);

    const prodStats = new Map();
    for (const p of products || []) {
      const cur = prodStats.get(p.seller_id) || { total: 0, approved: 0, pending: 0 };
      cur.total += 1;
      if (Number(p.approved) === 1) cur.approved += 1;
      else cur.pending += 1;
      prodStats.set(p.seller_id, cur);
    }

    const payStats = new Map();
    for (const py of payouts || []) {
      if (py.payout_status === 'Cancelled') continue;
      const cur = payStats.get(py.seller_id) || { gross: 0, commission: 0, net: 0, unpaid: 0 };
      cur.gross += Number(py.gross_amount) || 0;
      cur.commission += Number(py.commission_amount) || 0;
      cur.net += Number(py.net_payout) || 0;
      if (py.payout_status !== 'Paid') cur.unpaid += Number(py.net_payout) || 0;
      payStats.set(py.seller_id, cur);
    }

    const enrichedSellers = (sellers || []).map((s) => ({
      ...s,
      products: prodStats.get(s.id) || { total: 0, approved: 0, pending: 0 },
      earnings: payStats.get(s.id) || { gross: 0, commission: 0, net: 0, unpaid: 0 }
    }));

    return Response.json({
      ok: true,
      sellers: enrichedSellers,
      payouts: payouts || []
    });
  } catch (err) {
    return Response.json({ ok: false, error: err.message || 'Could not load shopkeepers.' }, { status: 500 });
  }
}

export async function onRequestPut({ request, env }) {
  if (!(await isOwnerApiAuthorized(request, env))) {
    return Response.json({ ok: false, error: 'Owner authorization required.' }, { status: 401 });
  }

  try {
    await ensureSellerTables(env.DB);
    const data = await request.json().catch(() => ({}));

    if (data.action === 'update_payout') {
      const id = Number(data.id);
      const payoutStatus = ['Pending', 'Ready', 'Paid', 'Cancelled'].includes(data.payout_status)
        ? data.payout_status
        : 'Pending';
      const payoutRef = String(data.payout_ref || '').trim().slice(0, 100);
      const paidAt = payoutStatus === 'Paid' ? new Date().toISOString() : '';

      if (!id) return Response.json({ ok: false, error: 'Missing payout id.' }, { status: 400 });

      await env.DB.prepare(
        'UPDATE seller_payouts SET payout_status = ?, payout_ref = ?, paid_at = CASE WHEN ? != "" THEN ? ELSE paid_at END WHERE id = ?'
      )
        .bind(payoutStatus, payoutRef, paidAt, paidAt, id)
        .run();

      return Response.json({ ok: true });
    }

    const id = Number(data.id);
    const status = ['Pending', 'Approved', 'Suspended'].includes(data.status) ? data.status : 'Pending';
    const commissionPct = Math.min(50, Math.max(0, Math.round(Number(data.commission_pct ?? 8))));

    if (!id) return Response.json({ ok: false, error: 'Missing seller id.' }, { status: 400 });

    await env.DB.prepare('UPDATE sellers SET status = ?, commission_pct = ? WHERE id = ?')
      .bind(status, commissionPct, id)
      .run();

    return Response.json({ ok: true });
  } catch (err) {
    return Response.json({ ok: false, error: err.message || 'Could not update seller.' }, { status: 400 });
  }
}
