// functions/api/technician/logout.js
import {
  buildTechnicianSessionCookie,
  deleteTechnicianSessionFromRequest
} from '../../_lib/technician-auth.js';

export async function onRequestPost({ request, env }) {
  try {
    await deleteTechnicianSessionFromRequest(request, env);
  } catch {}
  return Response.json(
    { ok: true },
    {
      status: 200,
      headers: { 'Set-Cookie': buildTechnicianSessionCookie(request, '', 0) }
    }
  );
}
