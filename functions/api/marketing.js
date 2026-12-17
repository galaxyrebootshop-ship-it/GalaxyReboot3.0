// functions/api/marketing.js
// Social Media Manager Studio API: campaigns, content creator deals, and promotional offers.

async function ensureMarketingTables(db) {
  await db.prepare(`
    CREATE TABLE IF NOT EXISTS marketing_campaigns (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      platform TEXT NOT NULL,
      campaign_type TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Idea',
      scheduled_date TEXT DEFAULT '',
      target_url TEXT DEFAULT '',
      caption_notes TEXT DEFAULT '',
      created_at TEXT NOT NULL
    )
  `).run();

  await db.prepare(`
    CREATE TABLE IF NOT EXISTS creator_deals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      creator_name TEXT NOT NULL,
      handle TEXT NOT NULL,
      platform TEXT NOT NULL,
      followers TEXT DEFAULT '',
      promo_code TEXT DEFAULT '',
      discount_offer TEXT DEFAULT '',
      payout_deal TEXT DEFAULT '',
      deal_status TEXT NOT NULL DEFAULT 'Outreach',
      deliverables TEXT DEFAULT '',
      post_link TEXT DEFAULT '',
      created_at TEXT NOT NULL
    )
  `).run();

  await db.prepare(`
    CREATE TABLE IF NOT EXISTS promotions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      promo_code TEXT NOT NULL,
      discount_text TEXT NOT NULL,
      channel TEXT NOT NULL DEFAULT 'All Channels',
      valid_till TEXT DEFAULT '',
      active INTEGER NOT NULL DEFAULT 1,
      notes TEXT DEFAULT '',
      created_at TEXT NOT NULL
    )
  `).run();
}

function isMarketingAuthorized(request, env) {
  const key = request.headers.get('x-marketing-key') || '';
  if (!key) return false;
  if (env.MARKETING_SECRET && key === env.MARKETING_SECRET) return true;
  if (env.ADMIN_SECRET && key === env.ADMIN_SECRET) return true;
  return false;
}

export async function onRequestGet({ request, env }) {
  if (!isMarketingAuthorized(request, env)) {
    return Response.json({ ok: false, error: 'Wrong marketing manager password.' }, { status: 401 });
  }
  await ensureMarketingTables(env.DB);
  const [campaignsRes, dealsRes, promosRes] = await Promise.all([
    env.DB.prepare('SELECT * FROM marketing_campaigns ORDER BY id DESC LIMIT 200').all(),
    env.DB.prepare('SELECT * FROM creator_deals ORDER BY id DESC LIMIT 200').all(),
    env.DB.prepare('SELECT * FROM promotions ORDER BY id DESC LIMIT 200').all()
  ]);

  return Response.json({
    ok: true,
    campaigns: campaignsRes.results || [],
    deals: dealsRes.results || [],
    promos: promosRes.results || []
  });
}

export async function onRequestPost({ request, env }) {
  if (!isMarketingAuthorized(request, env)) {
    return Response.json({ ok: false, error: 'Wrong marketing manager password.' }, { status: 401 });
  }
  await ensureMarketingTables(env.DB);
  const data = await request.json().catch(() => ({}));
  const kind = String(data.kind || '').trim();
  const today = new Date().toISOString().slice(0, 10);

  if (kind === 'campaign') {
    const title = String(data.title || '').trim().slice(0, 120);
    if (!title) return Response.json({ ok: false, error: 'Campaign title is required.' }, { status: 400 });
    await env.DB.prepare(
      `INSERT INTO marketing_campaigns (title, platform, campaign_type, status, scheduled_date, target_url, caption_notes, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(
        title,
        String(data.platform || 'Instagram').slice(0, 40),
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
    if (!creatorName || !handle) {
      return Response.json({ ok: false, error: 'Creator name and handle are required.' }, { status: 400 });
    }
    await env.DB.prepare(
      `INSERT INTO creator_deals (creator_name, handle, platform, followers, promo_code, discount_offer, payout_deal, deal_status, deliverables, post_link, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(
        creatorName,
        handle,
        String(data.platform || 'Instagram').slice(0, 40),
        String(data.followers || '').slice(0, 40),
        String(data.promo_code || '').trim().toUpperCase().slice(0, 30),
        String(data.discount_offer || '').slice(0, 80),
        String(data.payout_deal || '').slice(0, 80),
        String(data.deal_status || 'Outreach').slice(0, 30),
        String(data.deliverables || '').slice(0, 300),
        String(data.post_link || '').slice(0, 300),
        today
      )
      .run();
    return Response.json({ ok: true }, { status: 201 });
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
        String(data.channel || 'All Channels').slice(0, 40),
        String(data.valid_till || '').slice(0, 20),
        data.active === false || data.active === 0 ? 0 : 1,
        String(data.notes || '').slice(0, 400),
        today
      )
      .run();
    return Response.json({ ok: true }, { status: 201 });
  }

  return Response.json({ ok: false, error: 'Invalid item kind.' }, { status: 400 });
}

export async function onRequestPut({ request, env }) {
  if (!isMarketingAuthorized(request, env)) {
    return Response.json({ ok: false, error: 'Wrong marketing manager password.' }, { status: 401 });
  }
  await ensureMarketingTables(env.DB);
  const data = await request.json().catch(() => ({}));
  const kind = String(data.kind || '').trim();
  const id = Number(data.id);
  if (!id) return Response.json({ ok: false, error: 'Missing id.' }, { status: 400 });

  if (kind === 'campaign') {
    await env.DB.prepare(
      `UPDATE marketing_campaigns SET title = ?, platform = ?, campaign_type = ?, status = ?, scheduled_date = ?, target_url = ?, caption_notes = ? WHERE id = ?`
    )
      .bind(
        String(data.title || '').trim().slice(0, 120),
        String(data.platform || 'Instagram').slice(0, 40),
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
    await env.DB.prepare(
      `UPDATE creator_deals SET creator_name = ?, handle = ?, platform = ?, followers = ?, promo_code = ?, discount_offer = ?, payout_deal = ?, deal_status = ?, deliverables = ?, post_link = ? WHERE id = ?`
    )
      .bind(
        String(data.creator_name || '').trim().slice(0, 80),
        String(data.handle || '').trim().slice(0, 80),
        String(data.platform || 'Instagram').slice(0, 40),
        String(data.followers || '').slice(0, 40),
        String(data.promo_code || '').trim().toUpperCase().slice(0, 30),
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

  return Response.json({ ok: false, error: 'Invalid item kind.' }, { status: 400 });
}

export async function onRequestDelete({ request, env }) {
  if (!isMarketingAuthorized(request, env)) {
    return Response.json({ ok: false, error: 'Wrong marketing manager password.' }, { status: 401 });
  }
  await ensureMarketingTables(env.DB);
  const url = new URL(request.url);
  const kind = String(url.searchParams.get('kind') || '').trim();
  const id = Number(url.searchParams.get('id'));
  if (!id) return Response.json({ ok: false, error: 'Missing id.' }, { status: 400 });

  const tableMap = {
    campaign: 'marketing_campaigns',
    deal: 'creator_deals',
    promo: 'promotions'
  };
  const table = tableMap[kind];
  if (!table) return Response.json({ ok: false, error: 'Invalid item kind.' }, { status: 400 });

  await env.DB.prepare(`DELETE FROM ${table} WHERE id = ?`).bind(id).run();
  return Response.json({ ok: true });
}
