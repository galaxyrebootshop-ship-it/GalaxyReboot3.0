// functions/api/register.js
import {
  buildSessionCookie,
  createSession,
  ensureAuthTables,
  hashPassword,
  normalizePhone
} from '../_lib/auth.js';

export async function onRequestPost({ request, env }) {
  try {
    await ensureAuthTables(env.DB);
    const body = await request.json().catch(() => ({}));
    const name = String(body.name || '').trim();
    const phone = normalizePhone(body.phone);
    const email = String(body.email || '').trim();
    const password = String(body.password || '');

    if (!name) {
      return Response.json({ ok: false, error: 'Full name is required.' }, { status: 400 });
    }
    if (!phone || phone.length < 10) {
      return Response.json({ ok: false, error: 'Enter a valid 10-digit mobile number.' }, { status: 400 });
    }
    if (password.length < 6) {
      return Response.json({ ok: false, error: 'Password must be at least 6 characters.' }, { status: 400 });
    }

    const existing = await env.DB.prepare('SELECT id FROM users WHERE phone = ?').bind(phone).first();
    if (existing) {
      return Response.json(
        { ok: false, error: 'An account with this mobile number already exists. Please log in.' },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);
    const createdAt = new Date().toISOString();

    const insertRes = await env.DB.prepare(
      'INSERT INTO users (name, phone, email, password_hash, created_at) VALUES (?, ?, ?, ?, ?)'
    )
      .bind(name, phone, email, passwordHash, createdAt)
      .run();

    const userId = insertRes.meta?.last_row_id;
    const { token } = await createSession(env.DB, userId);

    return Response.json(
      {
        ok: true,
        user: {
          id: userId,
          name,
          phone,
          email,
          default_address: '',
          default_pincode: '',
          created_at: createdAt
        }
      },
      {
        status: 201,
        headers: { 'Set-Cookie': buildSessionCookie(request, token) }
      }
    );
  } catch (err) {
    return Response.json({ ok: false, error: err.message || 'Could not create account.' }, { status: 500 });
  }
}
