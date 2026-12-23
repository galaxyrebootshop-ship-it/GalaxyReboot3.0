// functions/api/creator-portal.js
// Self-service Content Creator App API: Register with own password + IG/FB/YT URLs, Log In, manage links, view live referrals & payouts.

import { hashPassword, normalizePhone, verifyPassword } from '../_lib/auth.js';
import { ensureMarketingAndReferralTables } from '../_lib/promo.js';
import { checkRateLimit, getClientIp } from '../_lib/rate-limit.js';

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

function sanitizeSocialUrl(raw) {
  const s = String(raw || '').trim().slice(0, 300);
  if (!s) return '';
  if (/^https?:\/\//i.test(s)) return s;
  if (/^[a-z][a-z0-9+.-]*:/i.test(s)) return '';
  return `https://${s}`;
}

async function createSessionResponse(request, db, deal, status = 200) {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  const token = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

  await db
    .prepare('INSERT INTO creator_sessions (token, creator_deal_id, expires_at, created_at) VALUES (?, ?, ?, ?)')
    .bind(token, deal.id, expiresAt, new Date().toISOString())
    .run();

  const dashboard = await loadCreatorDashboard(db, deal);
  return Response.json(
    { ok: true, authenticated: true, ...dashboard },
    { status, headers: { 'Set-Cookie': buildCreatorCookie(request, token, 30 * 24 * 60 * 60) } }
  );
}

export async function getSessionCreator(request, db) {
  await ensureMarketingAndReferralTables(db);
  const cookies = parseCookies(request.headers.get('Cookie'));
  const token = cookies[CREATOR_COOKIE];
  if (!token) return null;

  const row = await db
    .prepare(
      `SELECT d.id, d.creator_name, d.handle, d.platform, d.followers, d.promo_code,
              d.phone, d.email, d.instagram_url, d.facebook_url, d.youtube_url,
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
  const [{ results: events }, { results: videos }] = await Promise.all([
    db
      .prepare(
        `SELECT id, event_type, ref_code_id, customer_label, gross_amount, reward_amount,
                status, payout_ref, paid_at, created_at
         FROM referral_events
         WHERE creator_deal_id = ?
         ORDER BY id DESC LIMIT 200`
      )
      .bind(deal.id)
      .all(),
    db
      .prepare(
        `SELECT id, platform, title, video_url, has_uploaded_file, mime_type, total_size,
                status, manager_note, created_at
         FROM creator_videos
         WHERE creator_deal_id = ?
         ORDER BY id DESC LIMIT 100`
      )
      .bind(deal.id)
      .all()
  ]);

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
      followers: deal.followers || '',
      promo_code: deal.promo_code || '',
      phone: deal.phone || '',
      email: deal.email || '',
      instagram_url: deal.instagram_url || '',
      facebook_url: deal.facebook_url || '',
      youtube_url: deal.youtube_url || '',
      creator_upi: deal.creator_upi || '',
      target_referrals: Number(deal.target_referrals) || 10,
      reward_per_referral: Number(deal.reward_per_referral) || 0,
      commission_pct: Number(deal.commission_pct) || 0,
      discount_offer: deal.discount_offer || '',
      payout_deal: deal.payout_deal || '',
      deal_status: deal.deal_status || 'Pending Review',
      deliverables: deal.deliverables || ''
    },
    stats: {
      confirmedReferrals,
      ordersCount,
      bookingsCount,
      visitCount,
      totalEarned,
      paidAmount,
      pendingPayout,
      videosCount: (videos || []).length
    },
    events: list,
    videos: videos || []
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

    if (action === 'add_video') {
      const deal = await getSessionCreator(request, env.DB);
      if (!deal) return Response.json({ ok: false, error: 'Please sign in first.' }, { status: 401 });

      const platform = ['Instagram', 'Facebook', 'YouTube'].includes(body.platform) ? body.platform : 'Instagram';
      const title = String(body.title || '').trim().slice(0, 120);
      const isFileUpload = Boolean(body.is_file_upload);
      if (!title) return Response.json({ ok: false, error: 'Video title / reel caption is required.' }, { status: 400 });

      const today = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
      if (isFileUpload) {
        const mime = String(body.mime_type || 'video/mp4').trim().toLowerCase();
        const allowed = new Set(['video/mp4', 'video/webm', 'video/quicktime', 'video/x-m4v']);
        if (!allowed.has(mime)) {
          return Response.json({ ok: false, error: 'Only MP4, WebM, or MOV video files are supported.' }, { status: 400 });
        }
        const totalSize = Math.round(Number(body.total_size) || 0);
        if (totalSize <= 0 || totalSize > 12 * 1024 * 1024) {
          return Response.json({ ok: false, error: 'Video file must be 12 MB or smaller.' }, { status: 400 });
        }
        const ins = await env.DB.prepare(
          `INSERT INTO creator_videos (creator_deal_id, creator_name, platform, title, video_url, has_uploaded_file, mime_type, total_size, chunk_count, status, created_at)
           VALUES (?, ?, ?, ?, '', 1, ?, ?, 0, 'Submitted', ?)`
        )
          .bind(deal.id, deal.creator_name, platform, title, mime, totalSize, today)
          .run();
        const videoId = Number(ins.meta?.last_row_id);
        await env.DB.prepare('UPDATE creator_videos SET video_url = ? WHERE id = ?')
          .bind(`/api/creator-media?id=${videoId}`, videoId)
          .run();
        return Response.json({ ok: true, video_id: videoId }, { status: 201 });
      }

      const rawUrl = sanitizeSocialUrl(body.video_url);
      if (!rawUrl) {
        return Response.json({ ok: false, error: 'Paste a Reel / Short / YouTube URL or upload a video file.' }, { status: 400 });
      }
      await env.DB.prepare(
        `INSERT INTO creator_videos (creator_deal_id, creator_name, platform, title, video_url, has_uploaded_file, status, created_at)
         VALUES (?, ?, ?, ?, ?, 0, 'Submitted', ?)`
      )
        .bind(deal.id, deal.creator_name, platform, title, rawUrl, today)
        .run();
      const dashboard = await loadCreatorDashboard(env.DB, deal);
      return Response.json({ ok: true, ...dashboard }, { status: 201 });
    }

    if (action === 'upload_video_chunk') {
      const deal = await getSessionCreator(request, env.DB);
      if (!deal) return Response.json({ ok: false, error: 'Please sign in first.' }, { status: 401 });
      const videoId = Number(body.video_id);
      const chunkIndex = Number(body.chunk_index);
      const dataBase64 = String(body.data_base64 || '').trim();
      if (!videoId || chunkIndex < 0 || !dataBase64 || dataBase64.length > 500000) {
        return Response.json({ ok: false, error: 'Invalid video chunk.' }, { status: 400 });
      }
      const owned = await env.DB.prepare('SELECT id, total_size FROM creator_videos WHERE id = ? AND creator_deal_id = ?')
        .bind(videoId, deal.id)
        .first();
      if (!owned) return Response.json({ ok: false, error: 'Video not found.' }, { status: 404 });
      const maxChunks = Math.max(1, Math.ceil((Number(owned.total_size) || 12 * 1024 * 1024) / 262144) + 2);
      if (!Number.isInteger(chunkIndex) || chunkIndex >= maxChunks) {
        return Response.json({ ok: false, error: 'Chunk index out of range.' }, { status: 400 });
      }

      await env.DB.prepare(
        'INSERT OR REPLACE INTO creator_video_chunks (video_id, chunk_index, data_base64) VALUES (?, ?, ?)'
      )
        .bind(videoId, chunkIndex, dataBase64)
        .run();
      await env.DB.prepare('UPDATE creator_videos SET chunk_count = MAX(chunk_count, ?) WHERE id = ?')
        .bind(chunkIndex + 1, videoId)
        .run();
      return Response.json({ ok: true, chunk_index: chunkIndex });
    }

    if (action === 'delete_video') {
      const deal = await getSessionCreator(request, env.DB);
      if (!deal) return Response.json({ ok: false, error: 'Please sign in first.' }, { status: 401 });
      const videoId = Number(body.video_id);
      const owned = await env.DB.prepare('SELECT id, total_size FROM creator_videos WHERE id = ? AND creator_deal_id = ?')
        .bind(videoId, deal.id)
        .first();
      if (!owned) return Response.json({ ok: false, error: 'Video not found.' }, { status: 404 });
      const maxChunks = Math.max(1, Math.ceil((Number(owned.total_size) || 12 * 1024 * 1024) / 262144) + 2);
      if (!Number.isInteger(chunkIndex) || chunkIndex >= maxChunks) {
        return Response.json({ ok: false, error: 'Chunk index out of range.' }, { status: 400 });
      }

      await env.DB.prepare('DELETE FROM creator_video_chunks WHERE video_id = ?').bind(videoId).run();
      await env.DB.prepare('DELETE FROM creator_videos WHERE id = ? AND creator_deal_id = ?').bind(videoId, deal.id).run();
      const dashboard = await loadCreatorDashboard(env.DB, deal);
      return Response.json({ ok: true, ...dashboard });
    }

    if (action === 'update_profile' || action === 'update_upi') {
      const deal = await getSessionCreator(request, env.DB);
      if (!deal) return Response.json({ ok: false, error: 'Please sign in first.' }, { status: 401 });

      const creatorUpi = String(body.creator_upi ?? deal.creator_upi ?? '').trim().slice(0, 80);
      const instagramUrl =
        body.instagram_url !== undefined ? sanitizeSocialUrl(body.instagram_url) : deal.instagram_url || '';
      const facebookUrl =
        body.facebook_url !== undefined ? sanitizeSocialUrl(body.facebook_url) : deal.facebook_url || '';
      const youtubeUrl =
        body.youtube_url !== undefined ? sanitizeSocialUrl(body.youtube_url) : deal.youtube_url || '';
      const handle = String(body.handle ?? deal.handle ?? '').trim().slice(0, 80) || deal.handle;
      const followers = String(body.followers ?? deal.followers ?? '').trim().slice(0, 40);

      await env.DB.prepare(
        `UPDATE creator_deals
         SET creator_upi = ?, instagram_url = ?, facebook_url = ?, youtube_url = ?, handle = ?, followers = ?
         WHERE id = ?`
      )
        .bind(creatorUpi, instagramUrl, facebookUrl, youtubeUrl, handle, followers, deal.id)
        .run();

      const updated = await getSessionCreator(request, env.DB);
      const dashboard = await loadCreatorDashboard(env.DB, updated || deal);
      return Response.json({ ok: true, ...dashboard });
    }

    if (action === 'register') {
      const creatorName = String(body.creator_name || '').trim().slice(0, 80);
      const phone = normalizePhone(body.phone);
      const email = String(body.email || '').trim().toLowerCase().slice(0, 120);
      const password = String(body.password || '');
      const platform = ['Instagram', 'Facebook', 'YouTube'].includes(body.platform) ? body.platform : 'Instagram';
      const handle = String(body.handle || '').trim().slice(0, 80);
      const followers = String(body.followers || '').trim().slice(0, 40);
      const instagramUrl = sanitizeSocialUrl(body.instagram_url);
      const facebookUrl = sanitizeSocialUrl(body.facebook_url);
      const youtubeUrl = sanitizeSocialUrl(body.youtube_url);
      const creatorUpi = String(body.creator_upi || '').trim().slice(0, 80);

      if (!creatorName || !phone || phone.length < 10) {
        return Response.json({ ok: false, error: 'Full name and valid 10-digit mobile number required.' }, { status: 400 });
      }
      if (password.length < 6) {
        return Response.json({ ok: false, error: 'Create a password with at least 6 characters.' }, { status: 400 });
      }
      if (!instagramUrl && !facebookUrl && !youtubeUrl) {
        return Response.json(
          { ok: false, error: 'Add at least one Instagram, Facebook, or YouTube channel URL so we can verify your profile.' },
          { status: 400 }
        );
      }

      const existingPhone = await env.DB.prepare('SELECT id FROM creator_deals WHERE phone = ?')
        .bind(phone)
        .first();
      if (existingPhone) {
        return Response.json(
          { ok: false, error: 'A creator account with this mobile number already exists. Please log in.' },
          { status: 409 }
        );
      }

      let promoCode = String(body.promo_code || '')
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, '')
        .slice(0, 24);
      if (!promoCode) {
        const prefix = creatorName.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 6) || 'CREATOR';
        promoCode = `${prefix}${Math.floor(10 + Math.random() * 89)}`;
      }
      const existingCode = await env.DB.prepare('SELECT id FROM creator_deals WHERE UPPER(promo_code) = ?')
        .bind(promoCode)
        .first();
      if (existingCode) {
        if (body.promo_code) {
          return Response.json(
            { ok: false, error: `Referral code "${promoCode}" is already taken. Try another code.` },
            { status: 409 }
          );
        }
        promoCode = `${promoCode}${Math.floor(10 + Math.random() * 89)}`.slice(0, 24);
      }

      const passwordHash = await hashPassword(password);
      const today = new Date().toISOString().slice(0, 10);
      const effectiveHandle = handle || instagramUrl || youtubeUrl || facebookUrl;

      const ins = await env.DB.prepare(
        `INSERT INTO creator_deals (
          creator_name, handle, platform, followers, promo_code, phone, email, password_hash,
          instagram_url, facebook_url, youtube_url, creator_upi, target_referrals,
          reward_per_referral, commission_pct, deal_status, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 10, 0, 0, 'Pending Review', ?)`
      )
        .bind(
          creatorName,
          effectiveHandle,
          platform,
          followers,
          promoCode,
          phone,
          email,
          passwordHash,
          instagramUrl,
          facebookUrl,
          youtubeUrl,
          creatorUpi,
          today
        )
        .run();

      const deal = await env.DB.prepare(
        `SELECT id, creator_name, handle, platform, followers, promo_code, phone, email,
                instagram_url, facebook_url, youtube_url, creator_upi, target_referrals,
                reward_per_referral, commission_pct, discount_offer, payout_deal, deal_status,
                deliverables, created_at
         FROM creator_deals WHERE id = ?`
      )
        .bind(ins.meta?.last_row_id)
        .first();

      return createSessionResponse(request, env.DB, deal, 201);
    }

    // Login with mobile number, email, OR referral code + password (or legacy PIN if password_hash empty)
    const rawId = String(body.identifier || body.promo_code || '').trim();
    const password = String(body.password || body.creator_pin || '');
    if (!rawId || !password) {
      return Response.json(
        { ok: false, error: 'Enter your Mobile Number / Email / Referral Code and Password.' },
        { status: 400 }
      );
    }
    const rl = await checkRateLimit(env.DB, `creator_login:${getClientIp(request)}:${rawId.toLowerCase().slice(0, 40)}`, 12, 15 * 60 * 1000);
    if (!rl.allowed) {
      return Response.json(
        { ok: false, error: `Too many login attempts. Try again in ${rl.retryAfterSec}s.` },
        { status: 429 }
      );
    }

    const phone = normalizePhone(rawId);
    let deal = null;
    if (phone && !rawId.includes('@')) {
      deal = await env.DB.prepare('SELECT * FROM creator_deals WHERE phone = ? ORDER BY id DESC LIMIT 1')
        .bind(phone)
        .first();
    }
    if (!deal && rawId.includes('@')) {
      deal = await env.DB.prepare('SELECT * FROM creator_deals WHERE LOWER(email) = ? ORDER BY id DESC LIMIT 1')
        .bind(rawId.toLowerCase())
        .first();
    }
    if (!deal) {
      deal = await env.DB.prepare('SELECT * FROM creator_deals WHERE UPPER(promo_code) = ? ORDER BY id DESC LIMIT 1')
        .bind(rawId.toUpperCase())
        .first();
    }

    if (!deal) {
      return Response.json({ ok: false, error: 'Creator account not found. Sign up first!' }, { status: 401 });
    }

    let valid = false;
    if (deal.password_hash) {
      valid = await verifyPassword(password, deal.password_hash);
    } else if (deal.creator_pin && deal.creator_pin === password) {
      valid = true;
    }

    if (!valid) {
      return Response.json({ ok: false, error: 'Wrong password.' }, { status: 401 });
    }

    return createSessionResponse(request, env.DB, deal, 200);
  } catch (err) {
    return Response.json({ ok: false, error: err.message || 'Authentication failed.' }, { status: 500 });
  }
}
