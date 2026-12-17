// functions/api/shipping-quote.js
// Live shipping, volumetric packaging, COD/Postpaid surcharge, and Same-Day distance quote endpoint.
import { ensureProductsTableAndColumns } from '../_lib/product-schema.js';
import { computeShippingQuote } from '../_lib/shipping.js';

export async function onRequestPost({ request, env }) {
  try {
    const data = await request.json().catch(() => ({}));
    const rawItems = Array.isArray(data.items) ? data.items : [];
    const pincode = String(data.pincode || '').trim();
    const deliveryMode = String(data.deliveryMode || 'Shiprocket Standard Delivery');
    const paymentMethod = String(data.paymentMethod || 'UPI / Instant QR');

    const resolvedItems = [];
    if (env.DB && rawItems.length > 0) {
      await ensureProductsTableAndColumns(env.DB);
      for (const item of rawItems) {
        const pid = Number(item.id);
        const qty = Math.min(20, Math.max(1, Math.round(Number(item.qty) || 1)));
        const row = pid
          ? await env.DB.prepare('SELECT id, category, price FROM products WHERE id = ?').bind(pid).first()
          : null;
        resolvedItems.push({
          id: pid,
          category: row?.category || item.category || 'Cables, Adapters & Accessories',
          price: Number(row?.price ?? item.price ?? 0),
          qty
        });
      }
    }

    const quote = computeShippingQuote({
      items: resolvedItems,
      pincode,
      deliveryMode,
      paymentMethod
    });

    return Response.json({ ok: true, quote });
  } catch (err) {
    return Response.json(
      { ok: false, error: err.message || 'Could not calculate shipping quote.' },
      { status: 400 }
    );
  }
}
