// functions/api/logout.js
import { buildSessionCookie, deleteSessionFromRequest } from '../_lib/auth.js';

export async function onRequestPost({ request, env }) {
  try {
    await deleteSessionFromRequest(request, env);
    return Response.json(
      { ok: true },
      { headers: { 'Set-Cookie': buildSessionCookie(request, '', 0) } }
    );
  } catch (err) {
    return Response.json({ ok: false, error: err.message || 'Logout failed.' }, { status: 500 });
  }
}
