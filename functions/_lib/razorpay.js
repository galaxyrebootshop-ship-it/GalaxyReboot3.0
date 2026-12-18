// functions/_lib/razorpay.js
// Shared Razorpay API client, HMAC-SHA256 signature verification, and idempotent order helpers.
import { constantTimeEqual } from './rate-limit.js';

function toHex(buffer) {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function hmacSha256Hex(message, secret) {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(String(secret || '')),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const mac = await crypto.subtle.sign('HMAC', key, encoder.encode(String(message || '')));
  return toHex(mac);
}

export async function verifyRazorpaySignature(orderId, paymentId, signature, secret) {
  if (!orderId || !paymentId || !signature || !secret) return false;
  const expected = await hmacSha256Hex(`${orderId}|${paymentId}`, secret);
  return constantTimeEqual(expected, String(signature).trim().toLowerCase());
}

export async function verifyRazorpayWebhookSignature(rawBody, signature, webhookSecret) {
  if (!rawBody || !signature || !webhookSecret) return false;
  const expected = await hmacSha256Hex(rawBody, webhookSecret);
  return constantTimeEqual(expected, String(signature).trim().toLowerCase());
}

export function getRazorpayAuthHeader(env) {
  return `Basic ${btoa(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`)}`;
}

export async function createRazorpayOrderPaise(
  env,
  { amountPaise, currency = 'INR', receipt, notes = {} }
) {
  if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) {
    const err = new Error('Razorpay credentials are not configured on this server.');
    err.status = 401;
    throw err;
  }
  const amount = Math.round(Number(amountPaise));
  if (!Number.isFinite(amount) || amount < 100) {
    const err = new Error('Amount must be at least 100 paise (₹1.00).');
    err.status = 400;
    throw err;
  }
  const res = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: {
      Authorization: getRazorpayAuthHeader(env),
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      amount,
      currency: String(currency || 'INR').toUpperCase().slice(0, 6),
      receipt: String(receipt || `GR-${Date.now()}`).slice(0, 40),
      notes
    })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.id) {
    const err = new Error(data?.error?.description || 'Could not start Razorpay checkout.');
    err.status = res.status === 401 ? 401 : 500;
    throw err;
  }
  return data;
}

export async function createRazorpayRemoteOrder(env, { amountInRupees, receipt, notes = {} }) {
  const amountPaise = Math.max(100, Math.round(Number(amountInRupees) * 100));
  return createRazorpayOrderPaise(env, { amountPaise, currency: 'INR', receipt, notes });
}

export async function fetchRazorpayOrderPayments(env, razorpayOrderId) {
  if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) {
    throw new Error('Razorpay API keys are not configured.');
  }
  const res = await fetch(
    `https://api.razorpay.com/v1/orders/${encodeURIComponent(razorpayOrderId)}/payments`,
    {
      headers: { Authorization: getRazorpayAuthHeader(env) }
    }
  );
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error?.description || 'Could not fetch Razorpay payment status.');
  }
  return Array.isArray(data.items) ? data.items : [];
}

export async function captureAuthorizedRazorpayPayment(env, paymentId, amountPaise) {
  const res = await fetch(
    `https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}/capture`,
    {
      method: 'POST',
      headers: {
        Authorization: getRazorpayAuthHeader(env),
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        amount: amountPaise,
        currency: 'INR'
      })
    }
  );
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error?.description || 'Could not capture authorized payment.');
  }
  return data;
}

/**
 * Authoritatively verifies that a Razorpay order has a captured payment matching
 * the exact server-computed order total (in INR paise).
 */
export async function verifyCapturedRazorpayPayment(
  env,
  razorpayOrderId,
  expectedAmountRupees,
  preferredPaymentId = '',
  preverifiedPayment = null
) {
  const expectedPaise = Math.max(100, Math.round(Number(expectedAmountRupees) * 100));

  const matchesExpectation = (p) => {
    if (!p) return false;
    const status = String(p.status || '').toLowerCase();
    const currency = String(p.currency || 'INR').toUpperCase();
    const amount = Math.round(Number(p.amount) || 0);
    if (status && status !== 'captured') return false;
    if (preferredPaymentId && p.id && String(p.id) !== String(preferredPaymentId)) return false;
    return currency === 'INR' && amount === expectedPaise;
  };

  if (preverifiedPayment) {
    if (!matchesExpectation(preverifiedPayment)) {
      const err = new Error(
        `Payment amount or currency mismatch (expected ₹${expectedAmountRupees} INR).`
      );
      err.status = 400;
      throw err;
    }
    return preverifiedPayment;
  }

  const payments = await fetchRazorpayOrderPayments(env, razorpayOrderId);
  const validPayment = payments.find(
    (p) =>
      String(p.status || '').toLowerCase() === 'captured' &&
      String(p.currency || '').toUpperCase() === 'INR' &&
      Math.round(Number(p.amount) || 0) === expectedPaise &&
      (!preferredPaymentId || String(p.id) === String(preferredPaymentId))
  );

  if (!validPayment) {
    const err = new Error(
      `Captured Razorpay payment matching ₹${expectedAmountRupees} INR was not found for this order.`
    );
    err.status = 400;
    throw err;
  }

  return validPayment;
}
