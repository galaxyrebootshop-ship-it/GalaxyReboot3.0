// functions/_lib/seller-auth.js
// Shopkeeper / Vendor authentication, D1 tables, and session helpers.
import {
  buildCookieHeader,
  hashPassword,
  normalizePhone,
  parseCookies,
  verifyPassword
} from './auth.js';

export { hashPassword, normalizePhone, verifyPassword };

const SELLER_COOKIE_NAME = 'gr_seller_session';
const SELLER_SESSION_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days

function toHex(buffer) {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function ensureSellerTables(db) {
  await db.prepare(`
    CREATE TABLE IF NOT EXISTS sellers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      shop_name TEXT NOT NULL,
      owner_name TEXT NOT NULL,
      phone TEXT NOT NULL UNIQUE,
      email TEXT DEFAULT '',
      area TEXT DEFAULT '',
      address TEXT DEFAULT '',
      pincode TEXT DEFAULT '',
      upi_id TEXT DEFAULT '',
      gst_number TEXT DEFAULT '',
      password_hash TEXT NOT NULL,
      commission_pct INTEGER NOT NULL DEFAULT 8,
      status TEXT NOT NULL DEFAULT 'Pending',
      phone_verified INTEGER NOT NULL DEFAULT 0,
      last_login_at TEXT DEFAULT '',
      created_at TEXT NOT NULL
    )
  `).run();

  await db.prepare(`
    CREATE TABLE IF NOT EXISTS seller_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      token TEXT NOT NULL UNIQUE,
      seller_id INTEGER NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    )
  `).run();

  await db.prepare(`
    CREATE TABLE IF NOT EXISTS seller_payouts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      order_code TEXT NOT NULL,
      seller_id INTEGER NOT NULL,
      seller_name TEXT NOT NULL,
      item_name TEXT NOT NULL,
      qty INTEGER NOT NULL DEFAULT 1,
      gross_amount INTEGER NOT NULL,
      commission_pct INTEGER NOT NULL DEFAULT 8,
      commission_amount INTEGER NOT NULL DEFAULT 0,
      net_payout INTEGER NOT NULL,
      fulfillment_status TEXT NOT NULL DEFAULT 'New',
      payout_status TEXT NOT NULL DEFAULT 'Pending',
      payout_ref TEXT DEFAULT '',
      created_at TEXT NOT NULL,
      paid_at TEXT DEFAULT ''
    )
  `).run();
}

export function buildSellerSessionCookie(request, token, maxAge = SELLER_SESSION_TTL_SECONDS) {
  return buildCookieHeader(request, SELLER_COOKIE_NAME, token, maxAge);
}

export async function createSellerSession(db, sellerId) {
  const token = toHex(crypto.getRandomValues(new Uint8Array(32)));
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SELLER_SESSION_TTL_SECONDS * 1000).toISOString();
  await db
    .prepare('INSERT INTO seller_sessions (token, seller_id, expires_at, created_at) VALUES (?, ?, ?, ?)')
    .bind(token, sellerId, expiresAt, now.toISOString())
    .run();
  return { token, expiresAt };
}

export async function getSessionSeller(request, env) {
  if (!env || !env.DB) return null;
  await ensureSellerTables(env.DB);
  const cookies = parseCookies(request);
  const token = cookies[SELLER_COOKIE_NAME];
  if (!token) return null;

  const row = await env.DB.prepare(`
    SELECT s.id, s.shop_name, s.owner_name, s.phone, s.email, s.area, s.address, s.pincode,
           s.upi_id, s.gst_number, s.commission_pct, s.status, s.phone_verified, s.last_login_at, s.created_at,
           ss.expires_at
    FROM seller_sessions ss
    JOIN sellers s ON s.id = ss.seller_id
    WHERE ss.token = ?
  `)
    .bind(token)
    .first();

  if (!row) return null;
  if (new Date(row.expires_at).getTime() <= Date.now()) {
    await env.DB.prepare('DELETE FROM seller_sessions WHERE token = ?').bind(token).run();
    return null;
  }

  return {
    id: row.id,
    shop_name: row.shop_name,
    owner_name: row.owner_name,
    phone: row.phone,
    email: row.email || '',
    area: row.area || '',
    address: row.address || '',
    pincode: row.pincode || '',
    upi_id: row.upi_id || '',
    gst_number: row.gst_number || '',
    commission_pct: Number(row.commission_pct ?? 8),
    status: row.status || 'Pending',
    phone_verified: Number(row.phone_verified || 0),
    last_login_at: row.last_login_at || '',
    created_at: row.created_at
  };
}

export async function deleteSellerSessionFromRequest(request, env) {
  if (!env || !env.DB) return;
  await ensureSellerTables(env.DB);
  const cookies = parseCookies(request);
  const token = cookies[SELLER_COOKIE_NAME];
  if (token) {
    await env.DB.prepare('DELETE FROM seller_sessions WHERE token = ?').bind(token).run();
  }
}
