// functions/api/promo.js
import { lookupAndCalculatePromo } from '../_lib/promo.js';

export async function onRequestGet({ request, env }) {
  try {
    const url = new URL(request.url);
    const code = (url.searchParams.get('code') || '').trim();
    const subtotal = Number(url.searchParams.get('subtotal') || 0);
    const shipping = Number(url.searchParams.get('shipping') || 0);

    if (!code) {
      return Response.json({ ok: false, error: 'Please enter a promo code.' }, { status: 400 });
    }

    const promo = await lookupAndCalculatePromo(env.DB, code, subtotal, shipping);
    return Response.json({ ok: true, promo });
  } catch (err) {
    return Response.json({ ok: false, error: err.message || 'Invalid promo code.' }, { status: 400 });
  }
}
