// functions/api/product-reviews.js
// Product-specific ratings & verified customer reviews (Amazon/Flipkart style).

import { getSessionUser } from '../_lib/auth.js';
import { isOwnerApiAuthorized } from '../_lib/owner-auth.js';
import { ensureProductsTableAndColumns } from '../_lib/product-schema.js';

export async function getProductReviewSummary(db, productId) {
  const { results } = await db
    .prepare(
      'SELECT id, product_id, user_id, customer_name, rating, title, review_text, verified_purchase, created_at FROM product_reviews WHERE product_id = ? ORDER BY verified_purchase DESC, id DESC LIMIT 100'
    )
    .bind(productId)
    .all();

  const reviews = results || [];
  const counts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  let sum = 0;
  for (const r of reviews) {
    const star = Math.min(5, Math.max(1, Number(r.rating) || 5));
    counts[star] += 1;
    sum += star;
  }
  const total = reviews.length;
  const average = total ? Math.round((sum / total) * 10) / 10 : 0;

  return { reviews, ratingSummary: { average, total, counts } };
}

export async function onRequestGet({ request, env }) {
  try {
    await ensureProductsTableAndColumns(env.DB);
    const url = new URL(request.url);
    const productId = Number(url.searchParams.get('product_id'));
    if (!productId) {
      return Response.json({ ok: false, error: 'Missing product_id.' }, { status: 400 });
    }
    const data = await getProductReviewSummary(env.DB, productId);
    return Response.json({ ok: true, ...data });
  } catch (err) {
    return Response.json({ ok: false, error: err.message || 'Could not load reviews.' }, { status: 500 });
  }
}

export async function onRequestPost({ request, env }) {
  try {
    await ensureProductsTableAndColumns(env.DB);
    const user = await getSessionUser(request, env);
    if (!user) {
      return Response.json(
        { ok: false, requiresAuth: true, error: 'Please sign in to submit a product review.' },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const productId = Number(body.product_id);
    const rating = Math.min(5, Math.max(1, Math.round(Number(body.rating) || 5)));
    const title = String(body.title || '').trim().slice(0, 90);
    const reviewText = String(body.review_text || '').trim().slice(0, 1000);

    if (!productId || !reviewText) {
      return Response.json({ ok: false, error: 'Rating and review text are required.' }, { status: 400 });
    }

    const prod = await env.DB.prepare('SELECT id FROM products WHERE id = ?').bind(productId).first();
    if (!prod) {
      return Response.json({ ok: false, error: 'Product not found.' }, { status: 404 });
    }

    // Check if logged-in user actually purchased this item
    let verifiedPurchase = 0;
    try {
      const { results: userOrders } = await env.DB.prepare(
        'SELECT items_json FROM orders WHERE user_id = ? LIMIT 50'
      )
        .bind(user.id)
        .all();
      for (const o of userOrders || []) {
        const items = JSON.parse(o.items_json || '[]');
        if (Array.isArray(items) && items.some((it) => Number(it.id) === productId)) {
          verifiedPurchase = 1;
          break;
        }
      }
    } catch {}

    const dateLabel = new Date().toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });

    await env.DB.prepare(
      `INSERT INTO product_reviews (product_id, user_id, customer_name, rating, title, review_text, verified_purchase, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(productId, user.id, user.name, rating, title, reviewText, verifiedPurchase, dateLabel)
      .run();

    const summary = await getProductReviewSummary(env.DB, productId);
    return Response.json({ ok: true, verified_purchase: verifiedPurchase, ...summary }, { status: 201 });
  } catch (err) {
    return Response.json({ ok: false, error: err.message || 'Could not post review.' }, { status: 500 });
  }
}

export async function onRequestDelete({ request, env }) {
  if (!(await isOwnerApiAuthorized(request, env))) {
    return Response.json({ ok: false, error: 'Owner authorization required.' }, { status: 401 });
  }
  await ensureProductsTableAndColumns(env.DB);
  const url = new URL(request.url);
  const id = Number(url.searchParams.get('id'));
  if (!id) return Response.json({ ok: false, error: 'Missing review id.' }, { status: 400 });

  await env.DB.prepare('DELETE FROM product_reviews WHERE id = ?').bind(id).run();
  return Response.json({ ok: true });
}
