// functions/api/seller/logout.js
import { buildSellerSessionCookie, deleteSellerSessionFromRequest } from '../../_lib/seller-auth.js';

export async function onRequestPost({ request, env }) {
  try {
    await deleteSellerSessionFromRequest(request, env);
  } catch {}
  return Response.json(
    { ok: true },
    { headers: { 'Set-Cookie': buildSellerSessionCookie(request, '', 0) } }
  );
}
