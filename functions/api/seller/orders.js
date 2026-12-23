// functions/api/seller/orders.js
import { ensureSellerTables, getSessionSeller } from '../../_lib/seller-auth.js';

export async function onRequestPut({ request, env }) {
  try {
    await ensureSellerTables(env.DB);
    const seller = await getSessionSeller(request, env);
    if (!seller) {
      return Response.json({ ok: false, error: 'Please log in as a shop owner first.' }, { status: 401 });
    }
    if (seller.status === 'Suspended') {
      return Response.json({ ok: false, error: 'Your seller account is suspended.' }, { status: 403 });
    }

    const data = await request.json().catch(() => ({}));
    const id = Number(data.id);
    const allowedStatuses = ['New', 'Packed', 'Ready for Pickup'];
    const fulfillmentStatus = allowedStatuses.includes(data.fulfillment_status)
      ? data.fulfillment_status
      : 'Packed';

    if (!id) {
      return Response.json({ ok: false, error: 'Missing payout order id.' }, { status: 400 });
    }

    const res = await env.DB.prepare(
      'UPDATE seller_payouts SET fulfillment_status = ? WHERE id = ? AND seller_id = ?'
    )
      .bind(fulfillmentStatus, id, seller.id)
      .run();

    if (!res.meta || res.meta.changes === 0) {
      return Response.json({ ok: false, error: 'Order item not found for your shop.' }, { status: 404 });
    }

    return Response.json({ ok: true });
  } catch (err) {
    return Response.json({ ok: false, error: err.message || 'Could not update status.' }, { status: 400 });
  }
}
