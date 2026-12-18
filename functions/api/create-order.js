// functions/api/create-order.js
// Owner-restricted Razorpay Checkout Order Creation endpoint (customer checkout uses /api/orders with server-verified cart pricing).
import { isOwnerApiAuthorized } from '../_lib/owner-auth.js';
import { createRazorpayOrderPaise } from '../_lib/razorpay.js';

export async function onRequestPost({ request, env }) {
  try {
    if (!(await isOwnerApiAuthorized(request, env))) {
      return Response.json(
        { ok: false, error: 'Owner authorization required. Customer checkout must use /api/orders.' },
        { status: 401 }
      );
    }

    const data = await request.json().catch(() => ({}));
    const amountPaise = Math.round(Number(data.amount));
    if (!Number.isFinite(amountPaise) || amountPaise < 100) {
      return Response.json(
        { ok: false, error: 'Minimum order amount is 100 paise (₹1.00).' },
        { status: 400 }
      );
    }

    const rzpOrder = await createRazorpayOrderPaise(env, {
      amountPaise,
      currency: data.currency || 'INR',
      receipt: data.receipt || `GR-${Date.now()}`,
      notes: data.notes && typeof data.notes === 'object' ? data.notes : {}
    });

    return Response.json({
      ok: true,
      order_id: rzpOrder.id,
      amount: rzpOrder.amount,
      currency: rzpOrder.currency,
      key_id: env.RAZORPAY_KEY_ID
    });
  } catch (err) {
    const status = err.status === 401 ? 401 : err.status === 400 ? 400 : 500;
    return Response.json(
      { ok: false, error: err.message || 'Could not create Razorpay order.' },
      { status }
    );
  }
}
