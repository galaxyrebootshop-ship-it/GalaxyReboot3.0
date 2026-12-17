// functions/api/promo.js
import { lookupAndCalculatePromo, recordReferralEvent } from '../_lib/promo.js';

export async function onRequestGet({ request, env }) {
  try {
    const url = new URL(request.url);
    const code = (url.searchParams.get('code') || '').trim();
    const subtotal = Number(url.searchParams.get('subtotal') || 0);
    const shipping = Number(url.searchParams.get('shipping') || 0);
    const track = url.searchParams.get('track');

    if (!code) {
      return Response.json({ ok: false, error: 'Please enter a promo or referral code.' }, { status: 400 });
    }

    const promo = await lookupAndCalculatePromo(env.DB, code, subtotal, shipping);
    if (track === 'visit' || track === 'apply') {
      try {
        await recordReferralEvent(env.DB, {
          promoCode: promo.code,
          eventType: track === 'visit' ? 'link_visit' : 'code_applied'
        });
      } catch {}
    }

    return Response.json({ ok: true, promo });
  } catch (err) {
    return Response.json({ ok: false, error: err.message || 'Invalid promo code.' }, { status: 400 });
  }
}
