// functions/api/shipping-quote.js
// Live shipping, weight-based pricing, free delivery, and fitting charge quote endpoint.
import { ensureProductsTableAndColumns } from '../_lib/product-schema.js';
import { computeShippingQuote } from '../_lib/shipping.js';

export async function onRequestPost({ request, env }) {
  try {
    const data = await request.json().catch(() => ({}));
    const rawItems = Array.isArray(data.items) ? data.items : [];
    const pincode = String(data.pincode || '').trim();
    const deliveryMode = String(data.deliveryMode || 'Standard Delivery');
    const paymentMethod = String(data.paymentMethod || 'UPI / Instant QR');
    const wantInstall = Boolean(data.wantInstall);

    const resolvedItems = [];
    if (env.DB && rawItems.length > 0) {
      await ensureProductsTableAndColumns(env.DB);
      for (const item of rawItems) {
        const pid = Number(item.id);
        const qty = Math.min(20, Math.max(1, Math.round(Number(item.qty) || 1)));
        const row = pid
          ? await env.DB.prepare(
              'SELECT id, category, price, weight_kg, free_shipping FROM products WHERE id = ?'
            )
              .bind(pid)
              .first()
          : null;
        resolvedItems.push({
          id: pid,
          category: row?.category || item.category || 'Cables, Adapters & Accessories',
          price: Number(row?.price ?? item.price ?? 0),
          weight_kg: Number(row?.weight_kg ?? item.weight_kg ?? 0),
          free_shipping: Number(row?.free_shipping ?? item.free_shipping ?? 0),
          qty
        });
      }
    }

    const quote = computeShippingQuote({
      items: resolvedItems,
      pincode,
      deliveryMode,
      paymentMethod,
      wantInstall
    });

    return Response.json({ ok: true, quote });
  } catch (err) {
    return Response.json(
      { ok: false, error: err.message || 'Could not calculate delivery quote.' },
      { status: 400 }
    );
  }
}
