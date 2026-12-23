// functions/_lib/auth.js
// Shared authentication, password hashing, and session helpers for Cloudflare Pages Functions + D1.

const SESSION_COOKIE_NAME = 'gr_session';
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days
const PBKDF2_ITERATIONS = 100000;

export function normalizePhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  return digits.length >= 10 ? digits.slice(-10) : '';
}

function toHex(buffer) {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function fromHex(hex) {
  const clean = String(hex || '').trim();
  const bytes = new Uint8Array(clean.length / 2);
  for (let i = 0; i < bytes.length; i += 1) {
    bytes[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

function timingSafeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function deriveKeyHex(password, saltBytes) {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(String(password || '')),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBytes,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256'
    },
    keyMaterial,
    256
  );
  return toHex(bits);
}

export async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hashHex = await deriveKeyHex(password, salt);
  return `${toHex(salt)}:${hashHex}`;
}

export async function verifyPassword(password, storedHash) {
  const parts = String(storedHash || '').split(':');
  if (parts.length !== 2) return false;
  const [saltHex, expectedHex] = parts;
  if (!saltHex || !expectedHex) return false;
  const derivedHex = await deriveKeyHex(password, fromHex(saltHex));
  return timingSafeEqual(derivedHex, expectedHex);
}

let authTablesEnsured = false;

export async function ensureAuthTables(db) {
  if (authTablesEnsured) return;
  await db.prepare(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT NOT NULL UNIQUE,
      email TEXT DEFAULT '',
      default_address TEXT DEFAULT '',
      default_pincode TEXT DEFAULT '',
      password_hash TEXT NOT NULL,
      phone_verified INTEGER NOT NULL DEFAULT 0,
      last_login_at TEXT DEFAULT '',
      created_at TEXT NOT NULL
    )
  `).run();

  try {
    await db.prepare('ALTER TABLE users ADD COLUMN phone_verified INTEGER NOT NULL DEFAULT 0').run();
  } catch {}
  try {
    await db.prepare("ALTER TABLE users ADD COLUMN last_login_at TEXT DEFAULT ''").run();
  } catch {}

  await db.prepare(`
    CREATE TABLE IF NOT EXISTS otp_codes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      phone TEXT NOT NULL,
      purpose TEXT NOT NULL,
      code_hash TEXT NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    )
  `).run();

  await db.prepare(`
    CREATE TABLE IF NOT EXISTS sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      token TEXT NOT NULL UNIQUE,
      user_id INTEGER NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    )
  `).run();

  await db.prepare(`
    CREATE TABLE IF NOT EXISTS user_carts (
      user_id INTEGER PRIMARY KEY,
      items_json TEXT NOT NULL DEFAULT '[]',
      updated_at TEXT NOT NULL
    )
  `).run();

  await db.prepare(`
    CREATE TABLE IF NOT EXISTS customer_login_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      phone TEXT NOT NULL,
      event_type TEXT NOT NULL,
      otp_used INTEGER NOT NULL DEFAULT 0,
      ip_address TEXT DEFAULT '',
      user_agent TEXT DEFAULT '',
      created_at TEXT NOT NULL
    )
  `).run();
  authTablesEnsured = true;
}

export async function recordCustomerLoginEvent(db, request, { userId, name, phone, eventType = 'login', otpUsed = false }) {
  try {
    const ip = String(request.headers.get('CF-Connecting-IP') || request.headers.get('X-Forwarded-For') || '')
      .split(',')[0]
      .trim()
      .slice(0, 60);
    const ua = String(request.headers.get('User-Agent') || '').slice(0, 180);
    await db
      .prepare(
        `INSERT INTO customer_login_logs (user_id, name, phone, event_type, otp_used, ip_address, user_agent, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(userId, String(name || ''), String(phone || ''), eventType, otpUsed ? 1 : 0, ip, ua, new Date().toISOString())
      .run();
  } catch {}
}

export function buildCookieHeader(request, cookieName, token, maxAge = SESSION_TTL_SECONDS) {
  const isHttps = String(request.url || '').startsWith('https://');
  const parts = [
    `${cookieName}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAge}`
  ];
  if (isHttps) parts.push('Secure');
  return parts.join('; ');
}

export function getOtpProviderStatus(env) {
  if (env?.FAST2SMS_API_KEY) return { configured: true, channel: 'sms', provider: 'Fast2SMS' };
  if (env?.TWILIO_ACCOUNT_SID && env?.TWILIO_AUTH_TOKEN && env?.TWILIO_FROM) {
    return { configured: true, channel: 'sms', provider: 'Twilio SMS' };
  }
  if (env?.RESEND_API_KEY && env?.RESEND_FROM) {
    return { configured: true, channel: 'email', provider: 'Resend Email' };
  }
  return { configured: false, channel: null, provider: null };
}

async function sha256Hex(value) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(value)));
  return toHex(buf);
}

async function sendOtpMessage(env, { phone, email, code }) {
  if (env?.FAST2SMS_API_KEY) {
    const res = await fetch('https://www.fast2sms.com/dev/bulkV2', {
      method: 'POST',
      headers: {
        authorization: env.FAST2SMS_API_KEY,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        route: env.FAST2SMS_ROUTE || 'otp',
        variables_values: code,
        numbers: phone
      })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.return === false) {
      throw new Error(data.message?.[0] || data.message || 'Could not send SMS OTP via Fast2SMS.');
    }
    return { channel: 'sms', target: `******${phone.slice(-4)}` };
  }

  if (env?.TWILIO_ACCOUNT_SID && env?.TWILIO_AUTH_TOKEN && env?.TWILIO_FROM) {
    const auth = btoa(`${env.TWILIO_ACCOUNT_SID}:${env.TWILIO_AUTH_TOKEN}`);
    const body = new URLSearchParams({
      To: `+91${phone}`,
      From: env.TWILIO_FROM,
      Body: `Your Galaxy Reboot verification OTP is ${code}. Valid for 10 minutes.`
    });
    const res = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${env.TWILIO_ACCOUNT_SID}/Messages.json`,
      {
        method: 'POST',
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: body.toString()
      }
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.message || 'Could not send SMS OTP via Twilio.');
    }
    return { channel: 'sms', target: `******${phone.slice(-4)}` };
  }

  if (env?.RESEND_API_KEY && env?.RESEND_FROM) {
    if (!email) {
      throw new Error('An email address is required to receive your Email OTP.');
    }
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: env.RESEND_FROM,
        to: [email],
        subject: 'Your Galaxy Reboot Login OTP',
        text: `Your Galaxy Reboot verification code is ${code}. It expires in 10 minutes.`
      })
    });
    if (!res.ok) {
      throw new Error('Could not send Email OTP.');
    }
    const [u, domain] = email.split('@');
    const masked = `${(u || '').slice(0, 2)}***@${domain || ''}`;
    return { channel: 'email', target: masked };
  }

  throw new Error('No SMS or Email OTP provider configured.');
}

export async function issueOtpChallenge(db, env, { phone, email = '', purpose = 'login' }) {
  const latest = await db
    .prepare('SELECT created_at FROM otp_codes WHERE phone = ? AND purpose = ? ORDER BY id DESC LIMIT 1')
    .bind(phone, purpose)
    .first();

  if (latest?.created_at) {
    const elapsedMs = Date.now() - new Date(latest.created_at).getTime();
    if (elapsedMs < 60 * 1000) {
      const waitSec = Math.ceil((60 * 1000 - elapsedMs) / 1000);
      throw new Error(`Please wait ${waitSec}s before requesting another OTP.`);
    }
  }

  const rand = crypto.getRandomValues(new Uint32Array(1))[0];
  const code = String((rand % 900000) + 100000);
  const codeHash = await sha256Hex(`${phone}:${purpose}:${code}`);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 10 * 60 * 1000).toISOString();

  const delivery = await sendOtpMessage(env, { phone, email, code });

  await db.prepare('DELETE FROM otp_codes WHERE phone = ? AND purpose = ?').bind(phone, purpose).run();
  await db
    .prepare('INSERT INTO otp_codes (phone, purpose, code_hash, attempts, expires_at, created_at) VALUES (?, ?, ?, 0, ?, ?)')
    .bind(phone, purpose, codeHash, expiresAt, now.toISOString())
    .run();

  return delivery;
}

export async function verifyOtpChallenge(db, { phone, purpose = 'login', code }) {
  const cleanCode = String(code || '').replace(/\D/g, '').trim();
  if (cleanCode.length !== 6) {
    throw new Error('Please enter the 6-digit OTP code.');
  }

  const row = await db
    .prepare('SELECT id, code_hash, attempts, expires_at FROM otp_codes WHERE phone = ? AND purpose = ? ORDER BY id DESC LIMIT 1')
    .bind(phone, purpose)
    .first();

  if (!row) {
    throw new Error('OTP expired or not found. Please request a new code.');
  }
  if (new Date(row.expires_at).getTime() <= Date.now()) {
    await db.prepare('DELETE FROM otp_codes WHERE id = ?').bind(row.id).run();
    throw new Error('OTP expired. Please request a new code.');
  }
  if (Number(row.attempts) >= 5) {
    await db.prepare('DELETE FROM otp_codes WHERE id = ?').bind(row.id).run();
    throw new Error('Too many wrong OTP attempts. Please request a new code.');
  }

  const expectedHash = await sha256Hex(`${phone}:${purpose}:${cleanCode}`);
  if (!timingSafeEqual(expectedHash, row.code_hash)) {
    await db.prepare('UPDATE otp_codes SET attempts = attempts + 1 WHERE id = ?').bind(row.id).run();
    throw new Error('Invalid OTP code. Please try again.');
  }

  await db.prepare('DELETE FROM otp_codes WHERE id = ?').bind(row.id).run();
  return true;
}

export function parseCookies(request) {
  const header = request.headers.get('Cookie') || '';
  const cookies = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      try {
        cookies[key] = decodeURIComponent(val);
      } catch {
        cookies[key] = val;
      }
    }
  }
  return cookies;
}

export function buildSessionCookie(request, token, maxAge = SESSION_TTL_SECONDS) {
  const isHttps = String(request.url || '').startsWith('https://');
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAge}`
  ];
  if (isHttps) parts.push('Secure');
  return parts.join('; ');
}

export async function createSession(db, userId) {
  const tokenBytes = crypto.getRandomValues(new Uint8Array(32));
  const token = toHex(tokenBytes);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_TTL_SECONDS * 1000).toISOString();
  await db
    .prepare('INSERT INTO sessions (token, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)')
    .bind(token, userId, expiresAt, now.toISOString())
    .run();
  return { token, expiresAt };
}

export async function getSessionUser(request, env) {
  if (!env || !env.DB) return null;
  await ensureAuthTables(env.DB);
  const cookies = parseCookies(request);
  const token = cookies[SESSION_COOKIE_NAME];
  if (!token) return null;

  const row = await env.DB.prepare(`
    SELECT u.id, u.name, u.phone, u.email, u.default_address, u.default_pincode, u.created_at, s.expires_at
    FROM sessions s
    JOIN users u ON u.id = s.user_id
    WHERE s.token = ?
  `)
    .bind(token)
    .first();

  if (!row) return null;
  if (new Date(row.expires_at).getTime() <= Date.now()) {
    await env.DB.prepare('DELETE FROM sessions WHERE token = ?').bind(token).run();
    return null;
  }

  return {
    id: row.id,
    name: row.name,
    phone: row.phone,
    email: row.email || '',
    default_address: row.default_address || '',
    default_pincode: row.default_pincode || '',
    created_at: row.created_at
  };
}

export async function deleteSessionFromRequest(request, env) {
  if (!env || !env.DB) return;
  await ensureAuthTables(env.DB);
  const cookies = parseCookies(request);
  const token = cookies[SESSION_COOKIE_NAME];
  if (token) {
    await env.DB.prepare('DELETE FROM sessions WHERE token = ?').bind(token).run();
  }
}
