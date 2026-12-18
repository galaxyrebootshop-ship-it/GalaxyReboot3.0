// functions/api/verify-payment.js
// Standard Razorpay Checkout Payment Signature Verification endpoint.
import { verifyRazorpaySignature } from '../_lib/razorpay.js';
import { ensureOrdersTable, finalizePaidOrderByRzpOrderId } from './orders.js';

export async function onRequestPost({ request, env }) {
  try {
    if (!env.RAZORPAY_KEY_SECRET) {
      return Response.json(
        { ok: false, error: 'RAZORPAY_KEY_SECRET is not configured on this server.' },
        { status: 401 }
      );
    }

    const data = await request.json().catch(() => ({}));
    const orderId = String(data.razorpay_order_id || '').trim();
    const paymentId = String(data.razorpay_payment_id || '').trim();
    const signature = String(data.razorpay_signature || '').trim();

    if (!orderId || !paymentId || !signature) {
      return Response.json(
        {
          ok: false,
          verified: false,
          error: 'Missing razorpay_order_id, razorpay_payment_id, or razorpay_signature.'
        },
        { status: 400 }
      );
    }

    const isValid = await verifyRazorpaySignature(
      orderId,
      paymentId,
      signature,
      env.RAZORPAY_KEY_SECRET
    );
    if (!isValid) {
      return Response.json(
        { ok: false, verified: false, error: 'Invalid Razorpay payment signature.' },
        { status: 400 }
      );
    }

    // If a matching order draft exists in D1, verify amount/currency and mark it Paid (Online) idempotently
    let orderCode = '';
    if (env.DB) {
      await ensureOrdersTable(env.DB);
      const updated = await finalizePaidOrderByRzpOrderId(env, orderId, paymentId, signature);
      if (!updated) {
        return Response.json(
          { ok: false, verified: false, error: 'No matching order draft found for this Razorpay Order ID.' },
          { status: 404 }
        );
      }
      if (updated?.order_code) orderCode = updated.order_code;
    }

    return Response.json({
      ok: true,
      verified: true,
      razorpay_order_id: orderId,
      razorpay_payment_id: paymentId,
      order_code: orderCode
    });
  } catch (err) {
    return Response.json(
      { ok: false, verified: false, error: err.message || 'Verification error.' },
      { status: 500 }
    );
  }
}
