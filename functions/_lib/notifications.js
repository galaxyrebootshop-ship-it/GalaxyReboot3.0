// functions/_lib/notifications.js
// Notification storage, owner/customer Web Push dispatch, and auto punch-line campaign engine.
import { getOrCreateVapidKeys, sendWebPushToSubscription } from './webpush.js';

const STARTER_PUNCHLINES = [
  {
    title: 'Laptop acting like a tortoise? 🐢',
    body: 'Give it an SSD + thermal reboot! Book doorstep care in 30 seconds — ₹0 visit fee if you proceed.',
    promo_code: '',
    link_url: '/#book'
  },
  {
    title: 'Slow PC = Lost Time ⚡',
    body: 'Upgrade to an NVMe SSD or DDR4 RAM today. Genuine parts with optional doorstep fitting!',
    promo_code: '',
    link_url: '/#shop'
  },
  {
    title: 'Overheating? Keep your laptop cool! 🔥',
    body: 'Full fan dusting + Arctic-grade thermal paste service right at your home. Silent fans, faster speeds.',
    promo_code: '',
    link_url: '/#book'
  },
  {
    title: 'Fresh Windows + Free MS Office 💻',
    body: 'Clean OS setup, drivers & performance tuning at your doorstep across Kalyani, Haringhata & Kolkata.',
    promo_code: '',
    link_url: '/#services'
  },
  {
    title: 'Weekend Tech Refresh Deals ✨',
    body: 'Tested refurbished laptops, chargers, SSDs & accessories with warranty — Same-Day Bike Delivery available!',
    promo_code: '',
    link_url: '/#shop'
  },
  {
    title: 'Your PC deserves a Galaxy Reboot 🚀',
    body: 'Original-grade laptop adapters, high-speed RAM & live order tracking without the guesswork.',
    promo_code: '',
    link_url: '/#shop'
  }
];

let notifTablesEnsured = false;

export async function ensureNotificationTables(db) {
  if (notifTablesEnsured) return;
  await db.prepare('CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)').run();

  await db.prepare(`
    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      audience TEXT NOT NULL,
      user_id INTEGER DEFAULT NULL,
      phone TEXT DEFAULT '',
      order_code TEXT DEFAULT '',
      category TEXT NOT NULL DEFAULT 'general',
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      link_url TEXT DEFAULT '/',
      meta_json TEXT DEFAULT '{}',
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    )
  `).run();

  await db.prepare(`
    CREATE TABLE IF NOT EXISTS push_subscriptions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      audience TEXT NOT NULL,
      user_id INTEGER DEFAULT NULL,
      phone TEXT DEFAULT '',
      endpoint TEXT NOT NULL UNIQUE,
      p256dh TEXT NOT NULL,
      auth TEXT NOT NULL,
      user_agent TEXT DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )
  `).run();

  await db.prepare(`
    CREATE TABLE IF NOT EXISTS punchlines (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      promo_code TEXT DEFAULT '',
      link_url TEXT DEFAULT '/#shop',
      active INTEGER NOT NULL DEFAULT 1,
      times_sent INTEGER NOT NULL DEFAULT 0,
      last_sent_at TEXT DEFAULT '',
      created_at TEXT NOT NULL
    )
  `).run();

  const existingCount = await db.prepare('SELECT COUNT(*) AS cnt FROM punchlines').first();
  if (!existingCount || Number(existingCount.cnt) === 0) {
    const nowIso = new Date().toISOString();
    for (const p of STARTER_PUNCHLINES) {
      await db
        .prepare(
          'INSERT INTO punchlines (title, body, promo_code, link_url, active, times_sent, last_sent_at, created_at) VALUES (?, ?, ?, ?, 1, 0, ?, ?)'
        )
        .bind(p.title, p.body, p.promo_code, p.link_url, '', nowIso)
        .run();
    }
  }

  await db
    .prepare("INSERT OR IGNORE INTO settings (key, value) VALUES ('punchline_auto_enabled', '1')")
    .run();
  await db
    .prepare("INSERT OR IGNORE INTO settings (key, value) VALUES ('punchline_frequency_hours', '24')")
    .run();
  await db
    .prepare("INSERT OR IGNORE INTO settings (key, value) VALUES ('punchline_last_auto_at', '')")
    .run();
  notifTablesEnsured = true;
}

export async function getPunchlineSettings(db) {
  await ensureNotificationTables(db);
  const { results } = await db
    .prepare(
      "SELECT key, value FROM settings WHERE key IN ('punchline_auto_enabled', 'punchline_frequency_hours', 'punchline_last_auto_at')"
    )
    .all();
  const map = {};
  (results || []).forEach((r) => {
    map[r.key] = r.value;
  });
  return {
    autoEnabled: map.punchline_auto_enabled !== '0',
    frequencyHours: Math.max(1, Number(map.punchline_frequency_hours) || 24),
    lastAutoSentAt: map.punchline_last_auto_at || ''
  };
}

export async function dispatchPushToAudience(env, { audience, userId = null, phone = '', payload }) {
  try {
    await ensureNotificationTables(env.DB);
    let rows = [];
    if (audience === 'owner') {
      const { results } = await env.DB.prepare(
        "SELECT id, endpoint, p256dh, auth FROM push_subscriptions WHERE audience = 'owner'"
      ).all();
      rows = results || [];
    } else if (audience === 'broadcast') {
      const { results } = await env.DB.prepare(
        "SELECT id, endpoint, p256dh, auth FROM push_subscriptions WHERE audience = 'customer'"
      ).all();
      rows = results || [];
    } else if (audience === 'technician') {
      if (userId) {
        const { results } = await env.DB.prepare(
          "SELECT id, endpoint, p256dh, auth FROM push_subscriptions WHERE audience = 'technician' AND user_id = ?"
        )
          .bind(userId)
          .all();
        rows = results || [];
      } else {
        const { results } = await env.DB.prepare(
          "SELECT id, endpoint, p256dh, auth FROM push_subscriptions WHERE audience = 'technician'"
        ).all();
        rows = results || [];
      }
    } else if (audience === 'customer') {
      const cleanPhone = String(phone || '').replace(/\D/g, '').slice(-10);
      if (userId && cleanPhone) {
        const { results } = await env.DB.prepare(
          "SELECT id, endpoint, p256dh, auth FROM push_subscriptions WHERE audience = 'customer' AND (user_id = ? OR phone = ?)"
        )
          .bind(userId, cleanPhone)
          .all();
        rows = results || [];
      } else if (userId) {
        const { results } = await env.DB.prepare(
          "SELECT id, endpoint, p256dh, auth FROM push_subscriptions WHERE audience = 'customer' AND user_id = ?"
        )
          .bind(userId)
          .all();
        rows = results || [];
      } else if (cleanPhone) {
        const { results } = await env.DB.prepare(
          "SELECT id, endpoint, p256dh, auth FROM push_subscriptions WHERE audience = 'customer' AND phone = ?"
        )
          .bind(cleanPhone)
          .all();
        rows = results || [];
      }
    }

    if (!rows.length) return { sent: 0, total: 0 };

    const vapidKeys = await getOrCreateVapidKeys(env.DB, env);
    let sent = 0;
    for (const sub of rows) {
      try {
        const res = await sendWebPushToSubscription(sub, payload, vapidKeys, env);
        if (res.ok) {
          sent += 1;
        } else if (res.gone) {
          await env.DB.prepare('DELETE FROM push_subscriptions WHERE id = ?').bind(sub.id).run();
        }
      } catch {
        // Ignore single subscription delivery failure so other devices still receive push
      }
    }
    return { sent, total: rows.length };
  } catch {
    return { sent: 0, total: 0 };
  }
}

export async function createAndSendNotification(
  env,
  {
    audience = 'owner',
    userId = null,
    phone = '',
    orderCode = '',
    category = 'general',
    title,
    body,
    linkUrl = '/',
    meta = {},
    urgency = 'normal'
  }
) {
  await ensureNotificationTables(env.DB);
  const cleanPhone = String(phone || '').replace(/\D/g, '').slice(-10);
  const nowIso = new Date().toISOString();
  const insertRes = await env.DB.prepare(
    `INSERT INTO notifications (
      audience, user_id, phone, order_code, category, title, body, link_url, meta_json, is_read, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)`
  )
    .bind(
      audience,
      userId || null,
      cleanPhone,
      String(orderCode || ''),
      String(category || 'general'),
      String(title || '').slice(0, 140),
      String(body || '').slice(0, 400),
      String(linkUrl || '/').slice(0, 240),
      JSON.stringify(meta || {}),
      nowIso
    )
    .run();

  const notifId = Number(insertRes.meta?.last_row_id || 0);
  const pushResult = await dispatchPushToAudience(env, {
    audience,
    userId,
    phone: cleanPhone,
    payload: {
      id: notifId,
      title: String(title || ''),
      body: String(body || ''),
      url: linkUrl || '/',
      tag: orderCode ? `gr-${orderCode}` : `gr-${category}-${notifId}`,
      category,
      order_code: orderCode || '',
      urgency
    }
  });

  return { id: notifId, pushResult, created_at: nowIso };
}

export async function notifyOwnerNewOrder(env, orderRow, items = []) {
  const itemSummary = (items || [])
    .slice(0, 2)
    .map((i) => `${i.name} × ${i.qty}`)
    .join(', ');
  const extraCount = items.length > 2 ? ` +${items.length - 2} more` : '';
  const specFlag = orderRow.spec_notes ? ' • Spec Check Needed' : '';
  const title = `New Order ${orderRow.order_code} • ₹${Number(orderRow.total || 0).toLocaleString('en-IN')}`;
  const body = `${orderRow.customer_name} (${orderRow.phone}) • ${orderRow.delivery_mode} • ${orderRow.payment_status}${itemSummary ? ` • ${itemSummary}${extraCount}` : ''}${specFlag}`;

  await createAndSendNotification(env, {
    audience: 'owner',
    orderCode: orderRow.order_code,
    category: 'new_order',
    title,
    body,
    linkUrl: '/admin/?pane=orders',
    meta: {
      order_code: orderRow.order_code,
      total: Number(orderRow.total || 0),
      payment_status: orderRow.payment_status,
      delivery_mode: orderRow.delivery_mode
    },
    urgency: 'high'
  });
}

export async function notifyCustomerOrderPlaced(env, orderRow) {
  const title =
    orderRow.status === 'Pending Spec Confirmation'
      ? `Order ${orderRow.order_code} Received (Spec Check)`
      : `Order ${orderRow.order_code} Confirmed!`;
  const body =
    orderRow.status === 'Pending Spec Confirmation'
      ? `Total ₹${Number(orderRow.total || 0).toLocaleString('en-IN')}. We're confirming your requested spec and will update you here shortly.`
      : `Total ₹${Number(orderRow.total || 0).toLocaleString('en-IN')} (${orderRow.payment_status}). Tap to view your live Order ID & tracking updates.`;

  await createAndSendNotification(env, {
    audience: 'customer',
    userId: orderRow.user_id || null,
    phone: orderRow.phone || '',
    orderCode: orderRow.order_code,
    category: 'order_update',
    title,
    body,
    linkUrl: `/?track=${encodeURIComponent(orderRow.order_code)}`,
    meta: {
      order_code: orderRow.order_code,
      status: orderRow.status,
      tracking_id: orderRow.tracking_id || ''
    },
    urgency: 'high'
  });
}

export async function notifyCustomerOrderUpdated(env, orderRow) {
  const trackBit = orderRow.tracking_id ? ` • Tracking ID: ${orderRow.tracking_id}` : '';
  const title = `Order ${orderRow.order_code}: ${orderRow.status}`;
  const body = `Payment: ${orderRow.payment_status}${trackBit}. Tap to view live tracking details.`;

  await createAndSendNotification(env, {
    audience: 'customer',
    userId: orderRow.user_id || null,
    phone: orderRow.phone || '',
    orderCode: orderRow.order_code,
    category: 'order_update',
    title,
    body,
    linkUrl: `/?track=${encodeURIComponent(orderRow.order_code)}`,
    meta: {
      order_code: orderRow.order_code,
      status: orderRow.status,
      payment_status: orderRow.payment_status,
      tracking_id: orderRow.tracking_id || ''
    },
    urgency: 'high'
  });
}

export async function notifyOwnerNewBooking(env, booking) {
  const title = `New Service Booking ${booking.booking_code} • ${booking.area}`;
  const body = `${booking.customer_name} (${booking.phone}) • ${booking.device_type} — ${booking.service_needed} (${booking.visit_mode})`;
  await createAndSendNotification(env, {
    audience: 'owner',
    orderCode: booking.booking_code,
    category: 'new_booking',
    title,
    body,
    linkUrl: '/admin/?pane=bookings',
    meta: { booking_code: booking.booking_code, area: booking.area },
    urgency: 'high'
  });
}

export async function notifyCustomerBookingUpdate(env, booking, isNew = false) {
  const title = isNew
    ? `Service Booking ${booking.booking_code} Sent!`
    : `Booking ${booking.booking_code}: ${booking.status}`;
  const body = isNew
    ? `${booking.device_type} — ${booking.service_needed} (${booking.visit_mode}). Our team received your request and will confirm shortly.`
    : `Your ${booking.device_type} service booking (${booking.service_needed}) is now ${booking.status}.`;

  await createAndSendNotification(env, {
    audience: 'customer',
    userId: booking.user_id || null,
    phone: booking.phone || '',
    orderCode: booking.booking_code,
    category: 'booking_update',
    title,
    body,
    linkUrl: '/#book',
    meta: { booking_code: booking.booking_code, status: booking.status || 'New' },
    urgency: 'normal'
  });
}

export async function triggerNextPunchlineBroadcast(env, { force = false } = {}) {
  await ensureNotificationTables(env.DB);
  const settings = await getPunchlineSettings(env.DB);
  if (!force && !settings.autoEnabled) {
    return { triggered: false, reason: 'disabled' };
  }

  const nowMs = Date.now();
  const lastMs = settings.lastAutoSentAt ? new Date(settings.lastAutoSentAt).getTime() : 0;
  const intervalMs = settings.frequencyHours * 3600 * 1000;
  if (!force && lastMs && Number.isFinite(lastMs) && nowMs - lastMs < intervalMs) {
    return { triggered: false, reason: 'cooldown' };
  }

  // Pick the least-recently sent active punch line
  const nextPunch = await env.DB.prepare(
    'SELECT * FROM punchlines WHERE active = 1 ORDER BY times_sent ASC, id ASC LIMIT 1'
  ).first();

  if (!nextPunch) {
    return { triggered: false, reason: 'no_active_punchlines' };
  }

  const nowIso = new Date().toISOString();
  // Atomic-like guard on settings update to reduce duplicate concurrent sends
  if (!force) {
    const claim = await env.DB.prepare(
      "UPDATE settings SET value = ? WHERE key = 'punchline_last_auto_at' AND value = ?"
    )
      .bind(nowIso, settings.lastAutoSentAt || '')
      .run();
    if (!claim.meta || claim.meta.changes === 0) {
      return { triggered: false, reason: 'already_claimed' };
    }
  } else {
    await env.DB.prepare(
      "INSERT OR REPLACE INTO settings (key, value) VALUES ('punchline_last_auto_at', ?)"
    )
      .bind(nowIso)
      .run();
  }

  await env.DB.prepare(
    'UPDATE punchlines SET times_sent = times_sent + 1, last_sent_at = ? WHERE id = ?'
  )
    .bind(nowIso, nextPunch.id)
    .run();

  const bodyText = nextPunch.promo_code
    ? `${nextPunch.body} Use code ${nextPunch.promo_code}`
    : nextPunch.body;

  const res = await createAndSendNotification(env, {
    audience: 'broadcast',
    category: 'promo_punchline',
    title: nextPunch.title,
    body: bodyText,
    linkUrl: nextPunch.link_url || '/#shop',
    meta: {
      punchline_id: nextPunch.id,
      promo_code: nextPunch.promo_code || ''
    },
    urgency: 'normal'
  });

  return {
    triggered: true,
    punchline: nextPunch,
    notificationId: res.id,
    pushResult: res.pushResult
  };
}
