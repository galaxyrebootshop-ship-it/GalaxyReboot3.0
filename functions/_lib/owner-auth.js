// functions/_lib/owner-auth.js
// Owner Gmail verification via Cloudflare Access header or HMAC-signed Google Sign-In session cookie.
import { parseCookies } from './auth.js';
import { constantTimeEqual } from './rate-limit.js';

export const OWNER_COOKIE_NAME = 'gr_owner_session';
const OWNER_SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

export function getAllowedOwnerEmails(env) {
  return String(env?.OWNER_EMAIL || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

function getSigningSecret(env) {
  return String(env?.OWNER_SESSION_SECRET || env?.ADMIN_SECRET || '').trim();
}

function toBase64Url(bytes) {
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(str) {
  const padded = String(str || '').replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((String(str || '').length + 3) % 4);
  const bin = atob(padded);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

async function signPayload(payloadStr, secret) {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payloadStr));
  return toBase64Url(new Uint8Array(sig));
}

function timingSafeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function createOwnerSessionCookie(request, env, email) {
  const secret = getSigningSecret(env);
  if (!secret) {
    throw new Error('Set ADMIN_SECRET or OWNER_SESSION_SECRET in Cloudflare Secrets to use Gmail login.');
  }
  const payload = JSON.stringify({
    email: String(email || '').trim().toLowerCase(),
    exp: Date.now() + OWNER_SESSION_TTL_MS
  });
  const encoded = toBase64Url(new TextEncoder().encode(payload));
  const sig = await signPayload(encoded, secret);
  const token = `${encoded}.${sig}`;
  const isHttps = String(request.url || '').startsWith('https://');
  const parts = [
    `${OWNER_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${Math.floor(OWNER_SESSION_TTL_MS / 1000)}`
  ];
  if (isHttps) parts.push('Secure');
  return parts.join('; ');
}

export function clearOwnerSessionCookie(request) {
  const isHttps = String(request.url || '').startsWith('https://');
  const parts = [`${OWNER_COOKIE_NAME}=`, 'Path=/', 'HttpOnly', 'SameSite=Lax', 'Max-Age=0'];
  if (isHttps) parts.push('Secure');
  return parts.join('; ');
}

export async function getVerifiedOwnerEmail(request, env) {
  const allowed = getAllowedOwnerEmails(env);
  if (allowed.length === 0) return null;

  const cfEmail = String(request.headers.get('Cf-Access-Authenticated-User-Email') || '')
    .trim()
    .toLowerCase();
  if (cfEmail && allowed.includes(cfEmail)) {
    return cfEmail;
  }

  const secret = getSigningSecret(env);
  if (!secret) return null;

  const cookies = parseCookies(request);
  const token = cookies[OWNER_COOKIE_NAME];
  if (!token || !token.includes('.')) return null;

  const [encoded, sig] = token.split('.');
  if (!encoded || !sig) return null;

  const expectedSig = await signPayload(encoded, secret);
  if (!constantTimeEqual(sig, expectedSig)) return null;

  try {
    const json = JSON.parse(new TextDecoder().decode(fromBase64Url(encoded)));
    const email = String(json?.email || '').trim().toLowerCase();
    if (!email || !allowed.includes(email)) return null;
    if (Number(json?.exp) <= Date.now()) return null;
    return email;
  } catch {
    return null;
  }
}

export async function isOwnerApiAuthorized(request, env) {
  const verifiedEmail = await getVerifiedOwnerEmail(request, env);
  if (verifiedEmail) return true;

  // Once OWNER_EMAIL is configured, block raw ADMIN_SECRET-only access unless verified via Gmail.
  if (getAllowedOwnerEmails(env).length > 0) return false;

  const adminKey = request.headers.get('x-admin-key') || '';
  return Boolean(env?.ADMIN_SECRET && adminKey && constantTimeEqual(adminKey, env.ADMIN_SECRET));
}
