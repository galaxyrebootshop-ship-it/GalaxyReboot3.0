// functions/api/marketing.js
// Social Media Manager App API: Facebook/Instagram/YouTube accounts, campaigns, creator deals, referral ledger & payouts.

import { parseCookies } from '../_lib/auth.js';
import { ensureMarketingAndReferralTables } from '../_lib/promo.js';
import { checkRateLimit, constantTimeEqual, getClientIp } from '../_lib/rate-limit.js';

const MKT_COOKIE = 'gr_marketing_session';

async function signMarketingToken(secret) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(String(secret || '')),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const mac = await crypto.subtle.sign('HMAC', key, enc.encode('gr-marketing-session-v1'));
  return Array.from(new Uint8Array(mac), (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function isMarketingCookieAuthorized(request, env) {
  const cookies = parseCookies(request);
  const val = cookies[MKT_COOKIE] || '';
  if (!val) return false;
  if (env.MARKETING_SECRET && constantTimeEqual(val, await signMarketingToken(env.MARKETING_SECRET))) return true;
  if (env.ADMIN_SECRET && constantTimeEqual(val, await signMarketingToken(env.ADMIN_SECRET))) return true;
  return false;
}

async function isMarketingAuthorized(request, env) {
  if (await isMarketingCookieAuthorized(request, env)) return true;
  const key = request.headers.get('x-marketing-key') || '';
  if (!key) return false;
  if (env.MARKETING_SECRET && constantTimeEqual(key, env.MARKETING_SECRET)) return true;
  if (env.ADMIN_SECRET && constantTimeEqual(key, env.ADMIN_SECRET)) return true;
  return false;
}

function buildMarketingCookieHeader(request, value, maxAge) {
  const isHttps = new URL(request.url).protocol === 'https:';
  return `${MKT_COOKIE}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${
    isHttps ? '; Secure' : ''
  }`;
}

function randomCreatorPin() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i += 1) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export async function onRequestGet({ request, env }) {
  const rl = await checkRateLimit(env.DB, {
    scope: 'marketing_auth',
    key: getClientIp(request),
    windowSeconds: 600,
    maxAttempts: 60
  });
  if (!rl.allowed) {
    return Response.json({ ok: false, error: 'Too many requests. Please wait a few minutes.' }, { status: 429 });
  }
  if (!(await isMarketingAuthorized(request, env))) {
    return Response.json({ ok: false, error: 'Wrong marketing manager password.' }, { status: 401 });
  }
  await ensureMarketingAndReferralTables(env.DB);
  const [campaignsRes, dealsRes, promosRes, accountsRes, referralsRes, videosRes] = await Promise.all([
    env.DB.prepare('SELECT * FROM marketing_campaigns ORDER BY id DESC LIMIT 200').all(),
    env.DB.prepare(
      `SELECT id, creator_name, handle, platform, followers, promo_code, phone, email,
              instagram_url, facebook_url, youtube_url, creator_pin, creator_upi,
              target_referrals, reward_per_referral, commission_pct, discount_offer,
              payout_deal, deal_status, deliverables, post_link, created_at
       FROM creator_deals ORDER BY id DESC LIMIT 200`
    ).all(),
    env.DB.prepare('SELECT * FROM promotions ORDER BY id DESC LIMIT 200').all(),
    env.DB.prepare('SELECT * FROM social_accounts ORDER BY id DESC LIMIT 100').all(),
    env.DB.prepare('SELECT * FROM referral_events ORDER BY id DESC LIMIT 300').all(),
    env.DB.prepare(
      `SELECT v.*, d.promo_code, d.handle
       FROM creator_videos v
       LEFT JOIN creator_deals d ON d.id = v.creator_deal_id
       ORDER BY v.id DESC LIMIT 200`
    ).all()
  ]);

  const referrals = referralsRes.results || [];
  const statsByDeal = new Map();
  for (const r of referrals) {
    const id = Number(r.creator_deal_id);
    if (!statsByDeal.has(id)) {
      statsByDeal.set(id, { visits: 0, confirmed: 0, orders: 0, bookings: 0, earned: 0, paid: 0, unpaid: 0 });
    }
    const s = statsByDeal.get(id);
    if (r.event_type === 'link_visit' || r.event_type === 'code_applied') {
      s.visits += 1;
    } else if (r.status !== 'Cancelled') {
      s.confirmed += 1;
      if (r.event_type === 'order') s.orders += 1;
      if (r.event_type === 'booking') s.bookings += 1;
      const amt = Number(r.reward_amount) || 0;
      s.earned += amt;
      if (r.status === 'Paid') s.paid += amt;
      else s.unpaid += amt;
    }
  }

  const deals = (dealsRes.results || []).map((d) => ({
    ...d,
    referral_stats: statsByDeal.get(Number(d.id)) || {
      visits: 0,
      confirmed: 0,
      orders: 0,
      bookings: 0,
      earned: 0,
      paid: 0,
      unpaid: 0
    }
  }));

  const keyUsed = request.headers.get('x-marketing-key') || '';
  const headers = {};
  if (keyUsed) {
    const sessionVal = await signMarketingToken(keyUsed);
    headers['Set-Cookie'] = buildMarketingCookieHeader(request, sessionVal, 30 * 24 * 60 * 60);
  }

  return Response.json(
    {
      ok: true,
      campaigns: campaignsRes.results || [],
      deals,
      promos: promosRes.results || [],
      socialAccounts: accountsRes.results || [],
      referrals,
      creatorVideos: videosRes.results || []
    },
    { headers }
  );
}

export async function onRequestPost({ request, env }) {
  if (!(await isMarketingAuthorized(request, env))) {
    return Response.json({ ok: false, error: 'Wrong marketing manager password.' }, { status: 401 });
  }
  await ensureMarketingAndReferralTables(env.DB);
  const data = await request.json().catch(() => ({}));
  const kind = String(data.kind || '').trim();
  const today = new Date().toISOString().slice(0, 10);

  if (kind === 'social_account') {
    const accountName = String(data.account_name || '').trim().slice(0, 80);
    const handle = String(data.handle || '').trim().slice(0, 80);
    const platform = ['Instagram', 'Facebook', 'YouTube'].includes(data.platform) ? data.platform : 'Instagram';
    if (!accountName || !handle) {
      return Response.json({ ok: false, error: 'Account name and handle are required.' }, { status: 400 });
    }
    await env.DB.prepare(
      `INSERT INTO social_accounts (platform, account_name, handle, profile_url, followers_count, status, notes, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(
        platform,
        accountName,
        handle,
        String(data.profile_url || '').slice(0, 300),
        String(data.followers_count || '').slice(0, 40),
        String(data.status || 'Active').slice(0, 30),
        String(data.notes || '').slice(0, 300),
        today
      )
      .run();
    return Response.json({ ok: true }, { status: 201 });
  }

  if (kind === 'campaign') {
    const title = String(data.title || '').trim().slice(0, 120);
    if (!title) return Response.json({ ok: false, error: 'Campaign title is required.' }, { status: 400 });
    const platform = ['Instagram', 'Facebook', 'YouTube'].includes(data.platform) ? data.platform : 'Instagram';
    await env.DB.prepare(
      `INSERT INTO marketing_campaigns (title, platform, campaign_type, status, scheduled_date, target_url, caption_notes, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(
        title,
        platform,
        String(data.campaign_type || 'Reel / Short').slice(0, 40),
        String(data.status || 'Idea').slice(0, 30),
        String(data.scheduled_date || '').slice(0, 20),
        String(data.target_url || '').slice(0, 300),
        String(data.caption_notes || '').slice(0, 500),
        today
      )
      .run();
    return Response.json({ ok: true }, { status: 201 });
  }

  if (kind === 'deal') {
    const creatorName = String(data.creator_name || '').trim().slice(0, 80);
    const handle = String(data.handle || '').trim().slice(0, 80);
    const platform = ['Instagram', 'Facebook', 'YouTube'].includes(data.platform) ? data.platform : 'Instagram';
    if (!creatorName || !handle) {
      return Response.json({ ok: false, error: 'Creator name and handle are required.' }, { status: 400 });
    }
    const cleanBase = creatorName.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 6) || 'CREATOR';
    const promoCode = String(data.promo_code || `${cleanBase}${Math.floor(10 + Math.random() * 89)}`)
      .trim()
      .toUpperCase()
      .slice(0, 30);
    const creatorPin = String(data.creator_pin || '').trim().slice(0, 24) || randomCreatorPin();
    const targetReferrals = Math.max(1, Math.min(10000, Math.round(Number(data.target_referrals) || 10)));
    const rewardPerReferral = Math.max(0, Math.round(Number(data.reward_per_referral) || 0));
    const commissionPct = Math.max(0, Math.min(50, Math.round(Number(data.commission_pct) || 0)));

    await env.DB.prepare(
      `INSERT INTO creator_deals (
        creator_name, handle, platform, followers, promo_code, phone, email,
        instagram_url, facebook_url, youtube_url, creator_pin, creator_upi,
        target_referrals, reward_per_referral, commission_pct, discount_offer, payout_deal,
        deal_status, deliverables, post_link, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(
        creatorName,
        handle,
        platform,
        String(data.followers || '').slice(0, 40),
        promoCode,
        String(data.phone || '').trim().slice(0, 20),
        String(data.email || '').trim().slice(0, 120),
        String(data.instagram_url || '').trim().slice(0, 300),
        String(data.facebook_url || '').trim().slice(0, 300),
        String(data.youtube_url || '').trim().slice(0, 300),
        creatorPin,
        String(data.creator_upi || '').trim().slice(0, 80),
        targetReferrals,
        rewardPerReferral,
        commissionPct,
        String(data.discount_offer || '').slice(0, 80),
        String(data.payout_deal || '').slice(0, 80),
        String(data.deal_status || 'Outreach').slice(0, 30),
        String(data.deliverables || '').slice(0, 300),
        String(data.post_link || '').slice(0, 300),
        today
      )
      .run();
    return Response.json({ ok: true, promo_code: promoCode, creator_pin: creatorPin }, { status: 201 });
  }

  if (kind === 'promo') {
    const title = String(data.title || '').trim().slice(0, 100);
    const promoCode = String(data.promo_code || '').trim().toUpperCase().slice(0, 30);
    const discountText = String(data.discount_text || '').trim().slice(0, 80);
    if (!title || !promoCode || !discountText) {
      return Response.json({ ok: false, error: 'Offer title, promo code, and discount are required.' }, { status: 400 });
    }
    await env.DB.prepare(
      `INSERT INTO promotions (title, promo_code, discount_text, channel, valid_till, active, notes, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(
        title,
        promoCode,
        discountText,
        String(data.channel || 'Instagram / Facebook / YouTube').slice(0, 40),
        String(data.valid_till || '').slice(0, 20),
        data.active === false || data.active === 0 ? 0 : 1,
        String(data.notes || '').slice(0, 400),
        today
      )
      .run();
    return Response.json({ ok: true }, { status: 201 });
  }

  if (kind === 'mark_creator_paid') {
    const creatorDealId = Number(data.creator_deal_id);
    const payoutRef = String(data.payout_ref || '').trim().slice(0, 80);
    if (!creatorDealId || !payoutRef) {
      return Response.json({ ok: false, error: 'Creator ID and UPI/UTR payout reference required.' }, { status: 400 });
    }
    await env.DB.prepare(
      `UPDATE referral_events
       SET status = 'Paid', payout_ref = ?, paid_at = ?
       WHERE creator_deal_id = ? AND status = 'Confirmed' AND reward_amount > 0`
    )
      .bind(payoutRef, today, creatorDealId)
      .run();
    return Response.json({ ok: true });
  }

  return Response.json({ ok: false, error: 'Invalid item kind.' }, { status: 400 });
}

export async function onRequestPut({ request, env }) {
  if (!(await isMarketingAuthorized(request, env))) {
    return Response.json({ ok: false, error: 'Wrong marketing manager password.' }, { status: 401 });
  }
  await ensureMarketingAndReferralTables(env.DB);
  const data = await request.json().catch(() => ({}));
  const kind = String(data.kind || '').trim();
  const id = Number(data.id);
  if (!id) return Response.json({ ok: false, error: 'Missing id.' }, { status: 400 });
  const today = new Date().toISOString().slice(0, 10);

  if (kind === 'social_account') {
    const platform = ['Instagram', 'Facebook', 'YouTube'].includes(data.platform) ? data.platform : 'Instagram';
    await env.DB.prepare(
      `UPDATE social_accounts SET platform = ?, account_name = ?, handle = ?, profile_url = ?, followers_count = ?, status = ?, notes = ?, updated_at = ? WHERE id = ?`
    )
      .bind(
        platform,
        String(data.account_name || '').trim().slice(0, 80),
        String(data.handle || '').trim().slice(0, 80),
        String(data.profile_url || '').slice(0, 300),
        String(data.followers_count || '').slice(0, 40),
        String(data.status || 'Active').slice(0, 30),
        String(data.notes || '').slice(0, 300),
        today,
        id
      )
      .run();
    return Response.json({ ok: true });
  }

  if (kind === 'campaign') {
    const platform = ['Instagram', 'Facebook', 'YouTube'].includes(data.platform) ? data.platform : 'Instagram';
    await env.DB.prepare(
      `UPDATE marketing_campaigns SET title = ?, platform = ?, campaign_type = ?, status = ?, scheduled_date = ?, target_url = ?, caption_notes = ? WHERE id = ?`
    )
      .bind(
        String(data.title || '').trim().slice(0, 120),
        platform,
        String(data.campaign_type || 'Reel / Short').slice(0, 40),
        String(data.status || 'Idea').slice(0, 30),
        String(data.scheduled_date || '').slice(0, 20),
        String(data.target_url || '').slice(0, 300),
        String(data.caption_notes || '').slice(0, 500),
        id
      )
      .run();
    return Response.json({ ok: true });
  }

  if (kind === 'deal') {
    const platform = ['Instagram', 'Facebook', 'YouTube'].includes(data.platform) ? data.platform : 'Instagram';
    const targetReferrals = Math.max(1, Math.min(10000, Math.round(Number(data.target_referrals) || 10)));
    const rewardPerReferral = Math.max(0, Math.round(Number(data.reward_per_referral) || 0));
    const commissionPct = Math.max(0, Math.min(50, Math.round(Number(data.commission_pct) || 0)));

    await env.DB.prepare(
      `UPDATE creator_deals
       SET creator_name = ?, handle = ?, platform = ?, followers = ?, promo_code = ?,
           phone = COALESCE(NULLIF(?, ''), phone),
           email = COALESCE(NULLIF(?, ''), email),
           instagram_url = COALESCE(NULLIF(?, ''), instagram_url),
           facebook_url = COALESCE(NULLIF(?, ''), facebook_url),
           youtube_url = COALESCE(NULLIF(?, ''), youtube_url),
           creator_pin = CASE WHEN ? != '' THEN ? ELSE creator_pin END,
           creator_upi = ?, target_referrals = ?, reward_per_referral = ?, commission_pct = ?,
           discount_offer = ?, payout_deal = ?, deal_status = ?, deliverables = ?, post_link = ?
       WHERE id = ?`
    )
      .bind(
        String(data.creator_name || '').trim().slice(0, 80),
        String(data.handle || '').trim().slice(0, 80),
        platform,
        String(data.followers || '').slice(0, 40),
        String(data.promo_code || '').trim().toUpperCase().slice(0, 30),
        String(data.phone || '').trim().slice(0, 20),
        String(data.email || '').trim().slice(0, 120),
        String(data.instagram_url || '').trim().slice(0, 300),
        String(data.facebook_url || '').trim().slice(0, 300),
        String(data.youtube_url || '').trim().slice(0, 300),
        String(data.creator_pin || '').trim().slice(0, 24),
        String(data.creator_pin || '').trim().slice(0, 24),
        String(data.creator_upi || '').trim().slice(0, 80),
        targetReferrals,
        rewardPerReferral,
        commissionPct,
        String(data.discount_offer || '').slice(0, 80),
        String(data.payout_deal || '').slice(0, 80),
        String(data.deal_status || 'Outreach').slice(0, 30),
        String(data.deliverables || '').slice(0, 300),
        String(data.post_link || '').slice(0, 300),
        id
      )
      .run();
    return Response.json({ ok: true });
  }

  if (kind === 'promo') {
    await env.DB.prepare(
      `UPDATE promotions SET title = ?, promo_code = ?, discount_text = ?, channel = ?, valid_till = ?, active = ?, notes = ? WHERE id = ?`
    )
      .bind(
        String(data.title || '').trim().slice(0, 100),
        String(data.promo_code || '').trim().toUpperCase().slice(0, 30),
        String(data.discount_text || '').trim().slice(0, 80),
        String(data.channel || 'All Channels').slice(0, 40),
        String(data.valid_till || '').slice(0, 20),
        data.active === false || data.active === 0 ? 0 : 1,
        String(data.notes || '').slice(0, 400),
        id
      )
      .run();
    return Response.json({ ok: true });
  }

  if (kind === 'creator_video') {
    const status = ['Submitted', 'Approved', 'Featured', 'Needs Edit'].includes(data.status)
      ? data.status
      : 'Approved';
    await env.DB.prepare('UPDATE creator_videos SET status = ?, manager_note = ? WHERE id = ?')
      .bind(status, String(data.manager_note || '').trim().slice(0, 300), id)
      .run();
    return Response.json({ ok: true });
  }

  return Response.json({ ok: false, error: 'Invalid item kind.' }, { status: 400 });
}

export async function onRequestDelete({ request, env }) {
  const url = new URL(request.url);
  const kind = String(url.searchParams.get('kind') || '').trim();
  if (kind === 'logout') {
    return Response.json(
      { ok: true },
      { headers: { 'Set-Cookie': buildMarketingCookieHeader(request, '', 0) } }
    );
  }
  if (!(await isMarketingAuthorized(request, env))) {
    return Response.json({ ok: false, error: 'Wrong marketing manager password.' }, { status: 401 });
  }
  await ensureMarketingAndReferralTables(env.DB);
  const id = Number(url.searchParams.get('id'));
  if (!id) return Response.json({ ok: false, error: 'Missing id.' }, { status: 400 });

  if (kind === 'creator_video') {
    await env.DB.prepare('DELETE FROM creator_video_chunks WHERE video_id = ?').bind(id).run();
    await env.DB.prepare('DELETE FROM creator_videos WHERE id = ?').bind(id).run();
    return Response.json({ ok: true });
  }

  const tableMap = {
    campaign: 'marketing_campaigns',
    social_account: 'social_accounts',
    deal: 'creator_deals',
    promo: 'promotions'
  };
  const table = tableMap[kind];
  if (!table) return Response.json({ ok: false, error: 'Invalid item kind.' }, { status: 400 });

  await env.DB.prepare(`DELETE FROM ${table} WHERE id = ?`).bind(id).run();
  return Response.json({ ok: true });
}
