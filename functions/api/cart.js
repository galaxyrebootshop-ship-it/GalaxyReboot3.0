// functions/api/cart.js
import { ensureAuthTables, getSessionUser } from '../_lib/auth.js';

function sanitizeCartItems(items) {
  if (!Array.isArray(items)) return [];
  return items
    .map((item) => ({
      id: Number(item?.id),
      qty: Math.max(1, Math.min(20, Math.floor(Number(item?.qty) || 1)))
    }))
    .filter((item) => Number.isFinite(item.id) && item.id > 0);
}

export async function onRequestGet({ request, env }) {
  try {
    await ensureAuthTables(env.DB);
    const user = await getSessionUser(request, env);
    if (!user) {
      return Response.json({ ok: false, error: 'Not authenticated.' }, { status: 401 });
    }

    const row = await env.DB.prepare('SELECT items_json FROM user_carts WHERE user_id = ?')
      .bind(user.id)
      .first();

    let items = [];
    try {
      items = sanitizeCartItems(JSON.parse(row?.items_json || '[]'));
    } catch {}

    return Response.json({ ok: true, items });
  } catch (err) {
    return Response.json({ ok: false, error: err.message || 'Could not load cart.' }, { status: 500 });
  }
}

export async function onRequestPut({ request, env }) {
  try {
    await ensureAuthTables(env.DB);
    const user = await getSessionUser(request, env);
    if (!user) {
      return Response.json({ ok: false, error: 'Not authenticated.' }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const items = sanitizeCartItems(body.items);
    const updatedAt = new Date().toISOString();

    await env.DB.prepare(
      `INSERT INTO user_carts (user_id, items_json, updated_at)
       VALUES (?, ?, ?)
       ON CONFLICT(user_id) DO UPDATE SET
         items_json = excluded.items_json,
         updated_at = excluded.updated_at`
    )
      .bind(user.id, JSON.stringify(items), updatedAt)
      .run();

    return Response.json({ ok: true, items });
  } catch (err) {
    return Response.json({ ok: false, error: err.message || 'Could not save cart.' }, { status: 500 });
  }
}
