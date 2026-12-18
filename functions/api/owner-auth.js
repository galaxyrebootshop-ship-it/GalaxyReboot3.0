// functions/api/owner-auth.js
import {
  clearOwnerSessionCookie,
  createOwnerSessionCookie,
  getAllowedOwnerEmails,
  getVerifiedOwnerEmail
} from '../_lib/owner-auth.js';
import { checkRateLimit, getClientIp } from '../_lib/rate-limit.js';

export async function onRequestGet({ request, env }) {
  const allowed = getAllowedOwnerEmails(env);
  const verifiedEmail = await getVerifiedOwnerEmail(request, env);
  return Response.json({
    ok: true,
    ownerLocked: allowed.length > 0,
    googleSignInEnabled: Boolean(env.GOOGLE_CLIENT_ID),
    verifiedEmail
  });
}

export async function onRequestPost({ request, env }) {
  try {
    const rl = await checkRateLimit(env.DB, {
      scope: 'owner_auth',
      key: getClientIp(request),
      windowSeconds: 600,
      maxAttempts: 15
    });
    if (!rl.allowed) {
      return Response.json({ ok: false, error: 'Too many authentication attempts. Try again later.' }, { status: 429 });
    }

    const allowed = getAllowedOwnerEmails(env);
    if (allowed.length === 0) {
      return Response.json({ ok: false, error: 'OWNER_EMAIL is not configured.' }, { status: 400 });
    }
    if (!env.GOOGLE_CLIENT_ID) {
      return Response.json({ ok: false, error: 'GOOGLE_CLIENT_ID is not configured.' }, { status: 400 });
    }

    const body = await request.json().catch(() => ({}));
    const credential = String(body.credential || '').trim();
    if (!credential) {
      return Response.json({ ok: false, error: 'Missing Google sign-in token.' }, { status: 400 });
    }

    const verifyRes = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`
    );
    const info = await verifyRes.json().catch(() => ({}));
    if (!verifyRes.ok || !info.email) {
      return Response.json({ ok: false, error: 'Could not verify Google account.' }, { status: 401 });
    }

    if (String(info.aud || '') !== String(env.GOOGLE_CLIENT_ID)) {
      return Response.json({ ok: false, error: 'Google token audience mismatch.' }, { status: 401 });
    }

    const emailVerified = info.email_verified === true || info.email_verified === 'true';
    const email = String(info.email || '').trim().toLowerCase();
    if (!emailVerified || !allowed.includes(email)) {
      return Response.json(
        { ok: false, error: 'Access denied: Only the registered Owner Gmail can open Owner Studio.' },
        { status: 403 }
      );
    }

    const cookie = await createOwnerSessionCookie(request, env, email);
    return Response.json(
      { ok: true, email },
      { status: 200, headers: { 'Set-Cookie': cookie } }
    );
  } catch (err) {
    return Response.json({ ok: false, error: err.message || 'Authentication failed.' }, { status: 500 });
  }
}

export async function onRequestDelete({ request }) {
  return Response.json(
    { ok: true },
    { status: 200, headers: { 'Set-Cookie': clearOwnerSessionCookie(request) } }
  );
}
