// functions/api/notifications.js
// Unified Notifications, Web Push Subscriptions, Owner Alerts & Auto Punch-Line API.
import { getSessionUser, normalizePhone } from '../_lib/auth.js';
import {
  createAndSendNotification,
  ensureNotificationTables,
  getPunchlineSettings,
  triggerNextPunchlineBroadcast
} from '../_lib/notifications.js';
import { isOwnerApiAuthorized } from '../_lib/owner-auth.js';
import { getSessionTechnician } from '../_lib/technician-auth.js';
import { getOrCreateVapidKeys } from '../_lib/webpush.js';

export async function onRequestGet(context) {
  const { request, env } = context;
  try {
    await ensureNotificationTables(env.DB);
    const url = new URL(request.url);
    const action = url.searchParams.get('action') || '';
    const scope = url.searchParams.get('scope') || '';

    if (action === 'vapid_key') {
      const keys = await getOrCreateVapidKeys(env.DB, env);
      return Response.json({ ok: true, publicKey: keys.publicKey });
    }

    if (scope === 'technician') {
      const tech = await getSessionTechnician(request, env);
      if (!tech) {
        return Response.json({ ok: false, error: 'Technician login required.' }, { status: 401 });
      }
      const { results: techNotifs } = await env.DB.prepare(
        "SELECT * FROM notifications WHERE audience = 'technician' AND user_id = ? ORDER BY id DESC LIMIT 40"
      )
        .bind(tech.id)
        .all();
      return Response.json({ ok: true, notifications: techNotifs || [] });
    }

    if (scope === 'owner') {
      if (!(await isOwnerApiAuthorized(request, env))) {
        return Response.json({ ok: false, error: 'Owner authorization required.' }, { status: 401 });
      }
      const { results: notifs } = await env.DB.prepare(
        "SELECT * FROM notifications WHERE audience = 'owner' ORDER BY id DESC LIMIT 60"
      ).all();
      const unreadRow = await env.DB.prepare(
        "SELECT COUNT(*) AS cnt FROM notifications WHERE audience = 'owner' AND is_read = 0"
      ).first();
      const ownerSubRow = await env.DB.prepare(
        "SELECT COUNT(*) AS cnt FROM push_subscriptions WHERE audience = 'owner'"
      ).first();
      const custSubRow = await env.DB.prepare(
        "SELECT COUNT(*) AS cnt FROM push_subscriptions WHERE audience = 'customer'"
      ).first();
      const { results: punchlines } = await env.DB.prepare(
        'SELECT * FROM punchlines ORDER BY id DESC'
      ).all();
      const settings = await getPunchlineSettings(env.DB);

      return Response.json({
        ok: true,
        notifications: notifs || [],
        unreadCount: Number(unreadRow?.cnt || 0),
        ownerPushCount: Number(ownerSubRow?.cnt || 0),
        customerPushCount: Number(custSubRow?.cnt || 0),
        punchlines: punchlines || [],
        settings
      });
    }

    // Run periodic punch-line check asynchronously via waitUntil when available so GET stays fast
    const autoJob = triggerNextPunchlineBroadcast(env, { force: false }).catch(() => {});
    if (typeof context.waitUntil === 'function') {
      context.waitUntil(autoJob);
    } else {
      await autoJob;
    }

    const sessionUser = await getSessionUser(request, env);

    const { results: broadcasts } = await env.DB.prepare(
      "SELECT id, audience, order_code, category, title, body, link_url, meta_json, is_read, created_at FROM notifications WHERE audience = 'broadcast' ORDER BY id DESC LIMIT 15"
    ).all();

    let personal = [];
    if (sessionUser) {
      const { results: userNotifs } = await env.DB.prepare(
        `SELECT id, audience, order_code, category, title, body, link_url, meta_json, is_read, created_at
         FROM notifications
         WHERE audience = 'customer' AND (user_id = ? OR (phone != '' AND phone = ?))
         ORDER BY id DESC LIMIT 25`
      )
        .bind(sessionUser.id, sessionUser.phone)
        .all();
      personal = userNotifs || [];
    }

    const mergedMap = new Map();
    [...personal, ...(broadcasts || [])].forEach((n) => {
      if (n && n.id && !mergedMap.has(n.id)) mergedMap.set(n.id, n);
    });
    const notifications = Array.from(mergedMap.values()).sort((a, b) => b.id - a.id).slice(0, 30);

    return Response.json({
      ok: true,
      notifications
    });
  } catch (err) {
    return Response.json({ ok: false, error: err.message || 'Could not load notifications.' }, { status: 500 });
  }
}

export async function onRequestPost({ request, env }) {
  try {
    await ensureNotificationTables(env.DB);
    const data = await request.json().catch(() => ({}));
    const action = String(data.action || '').trim();

    if (action === 'subscribe') {
      const sub = data.subscription || {};
      const endpoint = String(sub.endpoint || '').trim();
      const p256dh = String(sub.keys?.p256dh || '').trim();
      const auth = String(sub.keys?.auth || '').trim();
      if (!endpoint || !p256dh || !auth) {
        return Response.json({ ok: false, error: 'Invalid push subscription object.' }, { status: 400 });
      }

      let requestedAudience = 'customer';
      if (data.audience === 'owner') requestedAudience = 'owner';
      else if (data.audience === 'technician') requestedAudience = 'technician';

      if (requestedAudience === 'owner' && !(await isOwnerApiAuthorized(request, env))) {
        return Response.json({ ok: false, error: 'Owner authorization required.' }, { status: 401 });
      }

      const techUser = requestedAudience === 'technician' ? await getSessionTechnician(request, env) : null;
      if (requestedAudience === 'technician' && !techUser) {
        return Response.json({ ok: false, error: 'Technician login required.' }, { status: 401 });
      }

      const sessionUser = requestedAudience === 'customer' ? await getSessionUser(request, env) : null;
      // Never accept unauthenticated phone numbers from client; only bind verified session phone
      const phone = sessionUser?.phone || techUser?.phone || '';
      const boundUserId = requestedAudience === 'technician' ? techUser.id : sessionUser?.id || null;
      const ua = String(request.headers.get('User-Agent') || '').slice(0, 180);
      const nowIso = new Date().toISOString();

      await env.DB.prepare(
        `INSERT INTO push_subscriptions (audience, user_id, phone, endpoint, p256dh, auth, user_agent, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(endpoint) DO UPDATE SET
           audience = excluded.audience,
           user_id = COALESCE(excluded.user_id, push_subscriptions.user_id),
           phone = CASE WHEN excluded.phone != '' THEN excluded.phone ELSE push_subscriptions.phone END,
           p256dh = excluded.p256dh,
           auth = excluded.auth,
           user_agent = excluded.user_agent,
           updated_at = excluded.updated_at`
      )
        .bind(requestedAudience, boundUserId, phone, endpoint, p256dh, auth, ua, nowIso, nowIso)
        .run();

      return Response.json({ ok: true, audience: requestedAudience });
    }

    if (action === 'unsubscribe') {
      const endpoint = String(data.endpoint || '').trim();
      if (endpoint) {
        if (await isOwnerApiAuthorized(request, env)) {
          await env.DB.prepare('DELETE FROM push_subscriptions WHERE endpoint = ?').bind(endpoint).run();
        } else {
          const sessionUser = await getSessionUser(request, env);
          if (sessionUser) {
            await env.DB.prepare(
              "DELETE FROM push_subscriptions WHERE endpoint = ? AND audience = 'customer' AND (user_id = ? OR user_id IS NULL)"
            )
              .bind(endpoint, sessionUser.id)
              .run();
          } else {
            await env.DB.prepare(
              "DELETE FROM push_subscriptions WHERE endpoint = ? AND audience = 'customer' AND user_id IS NULL"
            )
              .bind(endpoint)
              .run();
          }
        }
      }
      return Response.json({ ok: true });
    }

    if (action === 'mark_read') {
      const scope = data.scope === 'owner' ? 'owner' : 'customer';
      const id = Number(data.id || 0);
      if (scope === 'technician') {
      const tech = await getSessionTechnician(request, env);
      if (!tech) {
        return Response.json({ ok: false, error: 'Technician login required.' }, { status: 401 });
      }
      const { results: techNotifs } = await env.DB.prepare(
        "SELECT * FROM notifications WHERE audience = 'technician' AND user_id = ? ORDER BY id DESC LIMIT 40"
      )
        .bind(tech.id)
        .all();
      return Response.json({ ok: true, notifications: techNotifs || [] });
    }

    if (scope === 'owner') {
        if (!(await isOwnerApiAuthorized(request, env))) {
          return Response.json({ ok: false, error: 'Owner authorization required.' }, { status: 401 });
        }
        if (id) {
          await env.DB.prepare("UPDATE notifications SET is_read = 1 WHERE id = ? AND audience = 'owner'").bind(id).run();
        } else {
          await env.DB.prepare("UPDATE notifications SET is_read = 1 WHERE audience = 'owner'").run();
        }
        return Response.json({ ok: true });
      }

      const sessionUser = await getSessionUser(request, env);
      if (sessionUser) {
        if (id) {
          await env.DB.prepare(
            "UPDATE notifications SET is_read = 1 WHERE id = ? AND audience = 'customer' AND (user_id = ? OR phone = ?)"
          )
            .bind(id, sessionUser.id, sessionUser.phone)
            .run();
        } else {
          await env.DB.prepare(
            "UPDATE notifications SET is_read = 1 WHERE audience = 'customer' AND (user_id = ? OR phone = ?)"
          )
            .bind(sessionUser.id, sessionUser.phone)
            .run();
        }
      }
      return Response.json({ ok: true });
    }

    if (action === 'cron_punchline') {
      const authorized =
        (await isOwnerApiAuthorized(request, env)) ||
        Boolean(env.CRON_SECRET && data.secret === env.CRON_SECRET);
      if (!authorized) {
        return Response.json({ ok: false, error: 'Unauthorized.' }, { status: 401 });
      }
      const res = await triggerNextPunchlineBroadcast(env, { force: Boolean(data.force) });
      return Response.json({ ok: true, ...res });
    }

    // All remaining actions require Owner authorization
    if (!(await isOwnerApiAuthorized(request, env))) {
      return Response.json({ ok: false, error: 'Owner authorization required.' }, { status: 401 });
    }

    if (action === 'broadcast') {
      const title = String(data.title || '').trim().slice(0, 120);
      const body = String(data.body || '').trim().slice(0, 320);
      const promoCode = String(data.promo_code || '').trim().toUpperCase().slice(0, 30);
      const linkUrl = String(data.link_url || '/#shop').trim().slice(0, 200) || '/#shop';
      if (!title || !body) {
        return Response.json({ ok: false, error: 'Title and message are required.' }, { status: 400 });
      }
      const fullBody = promoCode && !body.includes(promoCode) ? `${body} Use code ${promoCode}` : body;
      const result = await createAndSendNotification(env, {
        audience: 'broadcast',
        category: 'promo_punchline',
        title,
        body: fullBody,
        linkUrl,
        meta: { promo_code: promoCode }
      });
      return Response.json({ ok: true, ...result }, { status: 201 });
    }

    if (action === 'save_punchline') {
      const id = Number(data.id || 0);
      const title = String(data.title || '').trim().slice(0, 120);
      const body = String(data.body || '').trim().slice(0, 300);
      const promoCode = String(data.promo_code || '').trim().toUpperCase().slice(0, 30);
      const linkUrl = String(data.link_url || '/#shop').trim().slice(0, 200) || '/#shop';
      if (!title || !body) {
        return Response.json({ ok: false, error: 'Punch line title and message are required.' }, { status: 400 });
      }
      if (id) {
        await env.DB.prepare(
          'UPDATE punchlines SET title = ?, body = ?, promo_code = ?, link_url = ? WHERE id = ?'
        )
          .bind(title, body, promoCode, linkUrl, id)
          .run();
        return Response.json({ ok: true, id });
      }
      const insert = await env.DB.prepare(
        'INSERT INTO punchlines (title, body, promo_code, link_url, active, times_sent, last_sent_at, created_at) VALUES (?, ?, ?, ?, 1, 0, ?, ?)'
      )
        .bind(title, body, promoCode, linkUrl, '', new Date().toISOString())
        .run();
      return Response.json({ ok: true, id: Number(insert.meta?.last_row_id || 0) }, { status: 201 });
    }

    if (action === 'toggle_punchline') {
      const id = Number(data.id || 0);
      const active = data.active ? 1 : 0;
      if (!id) {
        return Response.json({ ok: false, error: 'Missing punchline id.' }, { status: 400 });
      }
      await env.DB.prepare('UPDATE punchlines SET active = ? WHERE id = ?').bind(active, id).run();
      return Response.json({ ok: true });
    }

    if (action === 'update_settings') {
      const autoEnabled = data.autoEnabled === false || data.autoEnabled === '0' ? '0' : '1';
      const freqHours = Math.min(168, Math.max(1, Math.round(Number(data.frequencyHours) || 24)));
      await env.DB.prepare(
        "INSERT OR REPLACE INTO settings (key, value) VALUES ('punchline_auto_enabled', ?)"
      )
        .bind(autoEnabled)
        .run();
      await env.DB.prepare(
        "INSERT OR REPLACE INTO settings (key, value) VALUES ('punchline_frequency_hours', ?)"
      )
        .bind(String(freqHours))
        .run();
      return Response.json({ ok: true, autoEnabled: autoEnabled === '1', frequencyHours: freqHours });
    }

    if (action === 'send_next_punchline') {
      const specificId = Number(data.punchline_id || 0);
      if (specificId) {
        const p = await env.DB.prepare('SELECT * FROM punchlines WHERE id = ?').bind(specificId).first();
        if (!p) return Response.json({ ok: false, error: 'Punch line not found.' }, { status: 404 });
        const nowIso = new Date().toISOString();
        await env.DB.prepare(
          'UPDATE punchlines SET times_sent = times_sent + 1, last_sent_at = ? WHERE id = ?'
        )
          .bind(nowIso, p.id)
          .run();
        const bodyText = p.promo_code && !p.body.includes(p.promo_code) ? `${p.body} Use code ${p.promo_code}` : p.body;
        const sent = await createAndSendNotification(env, {
          audience: 'broadcast',
          category: 'promo_punchline',
          title: p.title,
          body: bodyText,
          linkUrl: p.link_url || '/#shop',
          meta: { punchline_id: p.id, promo_code: p.promo_code || '' }
        });
        return Response.json({ ok: true, triggered: true, punchline: p, ...sent });
      }
      const res = await triggerNextPunchlineBroadcast(env, { force: true });
      return Response.json({ ok: true, ...res });
    }

    return Response.json({ ok: false, error: 'Unknown action.' }, { status: 400 });
  } catch (err) {
    return Response.json({ ok: false, error: err.message || 'Notification action failed.' }, { status: 400 });
  }
}

export async function onRequestDelete({ request, env }) {
  if (!(await isOwnerApiAuthorized(request, env))) {
    return Response.json({ ok: false, error: 'Owner authorization required.' }, { status: 401 });
  }
  await ensureNotificationTables(env.DB);
  const url = new URL(request.url);
  const punchlineId = Number(url.searchParams.get('punchline_id') || 0);
  if (punchlineId) {
    await env.DB.prepare('DELETE FROM punchlines WHERE id = ?').bind(punchlineId).run();
    return Response.json({ ok: true });
  }
  if (url.searchParams.get('clear_read') === '1') {
    await env.DB.prepare("DELETE FROM notifications WHERE audience = 'owner' AND is_read = 1").run();
    return Response.json({ ok: true });
  }
  return Response.json({ ok: false, error: 'Missing delete target.' }, { status: 400 });
}
