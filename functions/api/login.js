// functions/api/login.js
import {
  buildSessionCookie,
  createSession,
  ensureAuthTables,
  normalizePhone,
  verifyPassword
} from '../_lib/auth.js';

export async function onRequestPost({ request, env }) {
  try {
    await ensureAuthTables(env.DB);
    const body = await request.json().catch(() => ({}));
    const phone = normalizePhone(body.phone);
    const password = String(body.password || '');

    if (!phone || phone.length < 10) {
      return Response.json({ ok: false, error: 'Enter a valid 10-digit mobile number.' }, { status: 400 });
    }
    if (!password) {
      return Response.json({ ok: false, error: 'Password is required.' }, { status: 400 });
    }

    const user = await env.DB.prepare(
      'SELECT id, name, phone, email, default_address, default_pincode, password_hash, created_at FROM users WHERE phone = ?'
    )
      .bind(phone)
      .first();

    if (!user || !(await verifyPassword(password, user.password_hash))) {
      return Response.json({ ok: false, error: 'Invalid mobile number or password.' }, { status: 401 });
    }

    const { token } = await createSession(env.DB, user.id);

    return Response.json(
      {
        ok: true,
        user: {
          id: user.id,
          name: user.name,
          phone: user.phone,
          email: user.email || '',
          default_address: user.default_address || '',
          default_pincode: user.default_pincode || '',
          created_at: user.created_at
        }
      },
      {
        headers: { 'Set-Cookie': buildSessionCookie(request, token) }
      }
    );
  } catch (err) {
    return Response.json({ ok: false, error: err.message || 'Login failed.' }, { status: 500 });
  }
}
