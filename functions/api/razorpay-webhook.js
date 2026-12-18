// functions/api/razorpay-webhook.js
// Server-to-server Razorpay webhook listener so interrupted mobile UPI/card payments still finalize cleanly.
import { verifyRazorpayWebhookSignature } from '../_lib/razorpay.js';
import {
  cancelPaidOrderRefund,
  ensureOrdersTable,
  finalizePaidOrderByRzpOrderId
} from './orders.js';

export async function onRequestPost({ request, env }) {
  try {
    if (!env.RAZORPAY_WEBHOOK_SECRET) {
      return Response.json(
        { ok: false, error: 'RAZORPAY_WEBHOOK_SECRET not configured.' },
        { status: 503 }
      );
    }

    const rawBody = await request.text();
    const sig = request.headers.get('X-Razorpay-Signature') || '';
    const valid = await verifyRazorpayWebhookSignature(
      rawBody,
      sig,
      env.RAZORPAY_WEBHOOK_SECRET
    );
    if (!valid) {
      return Response.json({ ok: false, error: 'Invalid webhook signature.' }, { status: 401 });
    }

    const eventData = JSON.parse(rawBody || '{}');
    const eventName = String(eventData.event || '');
    await ensureOrdersTable(env.DB);

    if (eventName === 'payment.captured' || eventName === 'order.paid') {
      const paymentEntity = eventData?.payload?.payment?.entity || {};
      const orderEntity = eventData?.payload?.order?.entity || {};
      const rzpOrderId = String(paymentEntity.order_id || orderEntity.id || '').trim();
      const rzpPaymentId = String(paymentEntity.id || '').trim();
      const paidAmountPaise = Number(paymentEntity.amount || orderEntity.amount_paid || 0);
      const paidCurrency = String(paymentEntity.currency || orderEntity.currency || 'INR').toUpperCase();

      if (rzpOrderId) {
        await finalizePaidOrderByRzpOrderId(env, rzpOrderId, rzpPaymentId, '', {
          id: rzpPaymentId,
          amount: paidAmountPaise,
          currency: paidCurrency,
          status: paymentEntity.status || 'captured'
        });
      }
      return Response.json({ ok: true, handled: eventName });
    }

    if (eventName === 'payment.failed') {
      const paymentEntity = eventData?.payload?.payment?.entity || {};
      const rzpOrderId = String(paymentEntity.order_id || '').trim();
      if (rzpOrderId) {
        await env.DB.prepare(
          `UPDATE orders
           SET payment_status = 'Payment Failed'
           WHERE razorpay_order_id = ? AND payment_status = 'Awaiting Online Payment'`
        )
          .bind(rzpOrderId)
          .run();
      }
      return Response.json({ ok: true, handled: eventName });
    }

    if (eventName === 'refund.processed') {
      const refundEntity = eventData?.payload?.refund?.entity || {};
      const paymentEntity = eventData?.payload?.payment?.entity || {};
      const rzpPaymentId = String(refundEntity.payment_id || paymentEntity.id || '').trim();
      if (rzpPaymentId) {
        await cancelPaidOrderRefund(env.DB, rzpPaymentId);
      }
      return Response.json({ ok: true, handled: eventName });
    }

    return Response.json({ ok: true, ignored: eventName });
  } catch (err) {
    return Response.json(
      { ok: false, error: err.message || 'Webhook processing error.' },
      { status: 500 }
    );
  }
}
