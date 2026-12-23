// functions/api/reviews.js
import { isOwnerApiAuthorized } from '../_lib/owner-auth.js';
import { checkRateLimit, getClientIp } from '../_lib/rate-limit.js';

export async function onRequestGet({ request, env }) {
  const isAdmin = await isOwnerApiAuthorized(request, env);

  const { results } = await env.DB.prepare(
    'SELECT id, date, name, area, service, rating, feedback FROM reviews ORDER BY id DESC'
  ).all();

  return Response.json({ ok: true, isAdmin, reviews: results || [] });
}

export async function onRequestPost({ request, env }) {
  const data = await request.json().catch(() => ({}));
  // Reject automated bot submissions via optional honeypot
  if (String(data.website || '').trim()) {
    return Response.json({ ok: false, error: 'Invalid submission.' }, { status: 400 });
  }

  const rl = await checkRateLimit(env.DB, `review:${getClientIp(request)}`, 3, 60 * 60 * 1000);
  if (!rl.allowed) {
    return Response.json(
      { ok: false, error: `Please wait before submitting another review (${rl.retryAfterSec}s).` },
      { status: 429 }
    );
  }

  const name = String(data.name || '').trim().slice(0, 60);
  const area = String(data.area || 'Kalyani').trim().slice(0, 50);
  const service = String(data.service || 'Full Laptop / PC Service').trim().slice(0, 80);
  const rating = Math.min(5, Math.max(1, Number(data.rating) || 5));
  const feedback = String(data.feedback || '').trim().slice(0, 500);

  if (!name || feedback.length < 10) {
    return Response.json({ ok: false, error: 'Name and a review of at least 10 characters are required.' }, { status: 400 });
  }

  const date = new Date().toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });

  await env.DB.prepare(
    'INSERT INTO reviews (date, name, area, service, rating, feedback) VALUES (?, ?, ?, ?, ?, ?)'
  )
    .bind(date, name, area, service, rating, feedback)
    .run();

  return Response.json({ ok: true, approved: true }, { status: 201 });
}

export async function onRequestPut({ request, env }) {
  if (!(await isOwnerApiAuthorized(request, env))) {
    return Response.json({ ok: false, error: 'Owner authorization required.' }, { status: 401 });
  }

  const data = await request.json().catch(() => ({}));
  const id = Number(data.id);
  const name = String(data.name || '').trim().slice(0, 60);
  const area = String(data.area || 'Kalyani').trim().slice(0, 50);
  const service = String(data.service || 'Full Laptop / PC Service').trim().slice(0, 80);
  const rating = Math.min(5, Math.max(1, Number(data.rating) || 5));
  const feedback = String(data.feedback || '').trim().slice(0, 500);

  if (!id || !name || !feedback) {
    return Response.json({ ok: false, error: 'Valid id, name, and feedback are required.' }, { status: 400 });
  }

  await env.DB.prepare(
    'UPDATE reviews SET name = ?, area = ?, service = ?, rating = ?, feedback = ? WHERE id = ?'
  )
    .bind(name, area, service, rating, feedback, id)
    .run();

  return Response.json({ ok: true });
}

export async function onRequestDelete({ request, env }) {
  if (!(await isOwnerApiAuthorized(request, env))) {
    return Response.json({ ok: false, error: 'Owner authorization required.' }, { status: 401 });
  }

  const url = new URL(request.url);
  const id = Number(url.searchParams.get('id'));
  if (!id) {
    return Response.json({ ok: false, error: 'Missing review id.' }, { status: 400 });
  }

  await env.DB.prepare('DELETE FROM reviews WHERE id = ?').bind(id).run();
  return Response.json({ ok: true });
}
