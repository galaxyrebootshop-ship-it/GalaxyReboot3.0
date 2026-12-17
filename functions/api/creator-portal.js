// functions/api/creator-portal.js
// Transparent Content Creator App API: sign in with Referral Code + PIN, track live referrals, earnings & payouts.

import { ensureMarketingAndReferralTables } from '../_lib/promo.js';

const CREATOR_COOKIE = 'gr_creator_session';

function parseCookies(header) {
  const map = {};
  if (!header) return map;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      map[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return map;
}

function buildCreatorCookie(request, token, maxAgeSeconds) {
  const isHttps = new URL(request.url).protocol === 'https:';
  return `${CREATOR_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSeconds}${
    isHttps ? '; Secure' : ''
  }`;
}

async function getSessionCreator(request, db) {
  await ensureMarketingAndReferralTables(db);
  const cookies = parseCookies(request.headers.get('Cookie'));
  const token = cookies[CREATOR_COOKIE];
  if (!token) return null;

  const row = await db
    .prepare(
      `SELECT d.id, d.creator_name, d.handle, d.platform, d.followers, d.promo_code,
              d.creator_upi, d.target_referrals, d.reward_per_referral, d.commission_pct,
              d.discount_offer, d.payout_deal, d.deal_status, d.deliverables, d.created_at,
              s.expires_at
       FROM creator_sessions s
       JOIN creator_deals d ON d.id = s.creator_deal_id
       WHERE s.token = ?`
    )
      .bind(token)
      .first();

  if (!row || (row.expires_at && row.expires_at < new Date().toISOString())) {
    return null;
  }
  return row;
}

async function loadCreatorDashboard(db, deal) {
  const { results: events } = await db
    .prepare(
      `SELECT id, event_type, ref_code_id, customer_label, gross_amount, reward_amount,
              status, payout_ref, paid_at, created_at
       FROM referral_events
       WHERE creator_deal_id = ?
       ORDER BY id DESC LIMIT 200`
    )
    .bind(deal.id)
    .all();

  const list = events || [];
  let confirmedReferrals = 0;
  let ordersCount = 0;
  let bookingsCount = 0;
  let visitCount = 0;
  let totalEarned = 0;
  let paidAmount = 0;
  let pendingPayout = 0;

  for (const ev of list) {
    if (ev.event_type === 'link_visit' || ev.event_type === 'code_applied') {
      visitCount += 1;
    } else if (ev.status !== 'Cancelled') {
      confirmedReferrals += 1;
      if (ev.event_type === 'order') ordersCount += 1;
      if (ev.event_type === 'booking') bookingsCount += 1;
      const amt = Number(ev.reward_amount) || 0;
      totalEarned += amt;
      if (ev.status === 'Paid') paidAmount += amt;
      else pendingPayout += amt;
    }
  }

  return {
    creator: {
      id: deal.id,
      creator_name: deal.creator_name,
      handle: deal.handle,
      platform: deal.platform,
      followers: deal.followers,
      promo_code: deal.promo_code,
      creator_upi: deal.creator_upi,
      target_referrals: Number(deal.target_referrals) || 10,
      reward_per_referral: Number(deal.reward_per_referral) || 0,
      commission_pct: Number(deal.commission_pct) || 0,
      discount_offer: deal.discount_offer,
      payout_deal: deal.payout_deal,
      deal_status: deal.deal_status,
      deliverables: deal.deliverables
    },
    stats: {
      confirmedReferrals,
      ordersCount,
      bookingsCount,
      visitCount,
      totalEarned,
      paidAmount,
      pendingPayout
    },
    events: list
  };
}

export async function onRequestGet({ request, env }) {
  try {
    const deal = await getSessionCreator(request, env.DB);
    if (!deal) {
      return Response.json({ ok: true, authenticated: false });
    }
    const dashboard = await loadCreatorDashboard(env.DB, deal);
    return Response.json({ ok: true, authenticated: true, ...dashboard });
  } catch (err) {
    return Response.json({ ok: false, error: err.message || 'Server error' }, { status: 500 });
  }
}

export async function onRequestPost({ request, env }) {
  try {
    await ensureMarketingAndReferralTables(env.DB);
    const body = await request.json().catch(() => ({}));
    const action = String(body.action || 'login');

    if (action === 'logout') {
      const cookies = parseCookies(request.headers.get('Cookie'));
      if (cookies[CREATOR_COOKIE]) {
        await env.DB.prepare('DELETE FROM creator_sessions WHERE token = ?')
          .bind(cookies[CREATOR_COOKIE])
          .run();
      }
      return Response.json(
        { ok: true },
        { status: 200, headers: { 'Set-Cookie': buildCreatorCookie(request, '', 0) } }
      );
    }

    if (action === 'update_upi') {
      const deal = await getSessionCreator(request, env.DB);
      if (!deal) return Response.json({ ok: false, error: 'Please sign in first.' }, { status: 401 });
      const upi = String(body.creator_upi || '').trim().slice(0, 80);
      await env.DB.prepare('UPDATE creator_deals SET creator_upi = ? WHERE id = ?')
        .bind(upi, deal.id)
        .run();
      const updated = await getSessionCreator(request, env.DB);
      const dashboard = await loadCreatorDashboard(env.DB, updated || { ...deal, creator_upi: upi });
      return Response.json({ ok: true, ...dashboard });
    }

    // Default: login with referral promo_code + creator_pin
    const promoCode = String(body.promo_code || '').trim().toUpperCase().slice(0, 30);
    const creatorPin = String(body.creator_pin || '').trim().slice(0, 24);
    if (!promoCode || !creatorPin) {
      return Response.json(
        { ok: false, error: 'Enter your Referral Code and Creator PIN.' },
        { status: 400 }
      );
    }

    const deal = await env.DB.prepare(
      `SELECT id, creator_name, handle, platform, followers, promo_code, creator_pin,
              creator_upi, target_referrals, reward_per_referral, commission_pct,
              discount_offer, payout_deal, deal_status, deliverables
       FROM creator_deals
       WHERE UPPER(promo_code) = ?
       ORDER BY id DESC LIMIT 1`
    )
      .bind(promoCode)
      .first();

    if (!deal || !deal.creator_pin || deal.creator_pin !== creatorPin) {
      return Response.json(
        { ok: false, error: 'Invalid Referral Code or Creator PIN. Ask Galaxy Reboot Marketing Manager.' },
        { status: 401 }
      );
    }

    const bytes = crypto.getRandomValues(new Uint8Array(24));
    const token = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

    await env.DB.prepare(
      'INSERT INTO creator_sessions (token, creator_deal_id, expires_at, created_at) VALUES (?, ?, ?, ?)'
    )
      .bind(token, deal.id, expiresAt, new Date().toISOString())
      .run();

    const dashboard = await loadCreatorDashboard(env.DB, deal);
    return Response.json(
      { ok: true, authenticated: true, ...dashboard },
      { status: 200, headers: { 'Set-Cookie': buildCreatorCookie(request, token, 30 * 24 * 60 * 60) } }
    );
  } catch (err) {
    return Response.json({ ok: false, error: err.message || 'Could not sign in.' }, { status: 500 });
  }
}
