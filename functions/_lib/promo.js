// functions/_lib/promo.js
// Shared promo, social accounts, content-creator deal & transparent referral tracking helpers.

export async function ensureMarketingAndReferralTables(db) {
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
    CREATE TABLE IF NOT EXISTS social_accounts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      platform TEXT NOT NULL,
      account_name TEXT NOT NULL,
      handle TEXT NOT NULL,
      profile_url TEXT DEFAULT '',
      followers_count TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'Active',
      notes TEXT DEFAULT '',
      updated_at TEXT NOT NULL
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

  await db.prepare(`
    CREATE TABLE IF NOT EXISTS creator_deals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      creator_name TEXT NOT NULL,
      handle TEXT NOT NULL,
      platform TEXT NOT NULL,
      followers TEXT DEFAULT '',
      promo_code TEXT DEFAULT '',
      phone TEXT DEFAULT '',
      email TEXT DEFAULT '',
      password_hash TEXT DEFAULT '',
      instagram_url TEXT DEFAULT '',
      facebook_url TEXT DEFAULT '',
      youtube_url TEXT DEFAULT '',
      creator_pin TEXT DEFAULT '',
      creator_upi TEXT DEFAULT '',
      target_referrals INTEGER NOT NULL DEFAULT 10,
      reward_per_referral INTEGER NOT NULL DEFAULT 0,
      commission_pct INTEGER NOT NULL DEFAULT 0,
      discount_offer TEXT DEFAULT '',
      payout_deal TEXT DEFAULT '',
      deal_status TEXT NOT NULL DEFAULT 'Outreach',
      deliverables TEXT DEFAULT '',
      post_link TEXT DEFAULT '',
      created_at TEXT NOT NULL
    )
  `).run();

  const cols = await db.prepare('PRAGMA table_info(creator_deals)').all();
  const names = new Set((cols.results || []).map((c) => c.name));
  if (!names.has('phone')) {
    await db.prepare("ALTER TABLE creator_deals ADD COLUMN phone TEXT DEFAULT ''").run();
  }
  if (!names.has('email')) {
    await db.prepare("ALTER TABLE creator_deals ADD COLUMN email TEXT DEFAULT ''").run();
  }
  if (!names.has('password_hash')) {
    await db.prepare("ALTER TABLE creator_deals ADD COLUMN password_hash TEXT DEFAULT ''").run();
  }
  if (!names.has('instagram_url')) {
    await db.prepare("ALTER TABLE creator_deals ADD COLUMN instagram_url TEXT DEFAULT ''").run();
  }
  if (!names.has('facebook_url')) {
    await db.prepare("ALTER TABLE creator_deals ADD COLUMN facebook_url TEXT DEFAULT ''").run();
  }
  if (!names.has('youtube_url')) {
    await db.prepare("ALTER TABLE creator_deals ADD COLUMN youtube_url TEXT DEFAULT ''").run();
  }
  if (!names.has('creator_pin')) {
    await db.prepare("ALTER TABLE creator_deals ADD COLUMN creator_pin TEXT DEFAULT ''").run();
  }
  if (!names.has('creator_upi')) {
    await db.prepare("ALTER TABLE creator_deals ADD COLUMN creator_upi TEXT DEFAULT ''").run();
  }
  if (!names.has('target_referrals')) {
    await db.prepare('ALTER TABLE creator_deals ADD COLUMN target_referrals INTEGER NOT NULL DEFAULT 10').run();
  }
  if (!names.has('reward_per_referral')) {
    await db.prepare('ALTER TABLE creator_deals ADD COLUMN reward_per_referral INTEGER NOT NULL DEFAULT 0').run();
  }
  if (!names.has('commission_pct')) {
    await db.prepare('ALTER TABLE creator_deals ADD COLUMN commission_pct INTEGER NOT NULL DEFAULT 0').run();
  }

  await db.prepare(`
    CREATE TABLE IF NOT EXISTS referral_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      creator_deal_id INTEGER NOT NULL,
      creator_name TEXT NOT NULL,
      promo_code TEXT NOT NULL,
      event_type TEXT NOT NULL,
      ref_code_id TEXT DEFAULT '',
      customer_label TEXT DEFAULT '',
      gross_amount INTEGER NOT NULL DEFAULT 0,
      reward_amount INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'Confirmed',
      payout_ref TEXT DEFAULT '',
      paid_at TEXT DEFAULT '',
      created_at TEXT NOT NULL
    )
  `).run();
  await db.prepare('CREATE INDEX IF NOT EXISTS idx_referral_events_deal ON referral_events(creator_deal_id, id)').run();

  await db.prepare(`
    CREATE TABLE IF NOT EXISTS creator_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      token TEXT NOT NULL UNIQUE,
      creator_deal_id INTEGER NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    )
  `).run();

  await db.prepare(`
    CREATE TABLE IF NOT EXISTS creator_videos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      creator_deal_id INTEGER NOT NULL,
      creator_name TEXT NOT NULL,
      platform TEXT NOT NULL,
      title TEXT NOT NULL,
      video_url TEXT DEFAULT '',
      has_uploaded_file INTEGER NOT NULL DEFAULT 0,
      mime_type TEXT DEFAULT '',
      total_size INTEGER NOT NULL DEFAULT 0,
      chunk_count INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'Submitted',
      manager_note TEXT DEFAULT '',
      created_at TEXT NOT NULL
    )
  `).run();
  await db.prepare('CREATE INDEX IF NOT EXISTS idx_creator_videos_deal ON creator_videos(creator_deal_id, id)').run();

  await db.prepare(`
    CREATE TABLE IF NOT EXISTS creator_video_chunks (
      video_id INTEGER NOT NULL,
      chunk_index INTEGER NOT NULL,
      data_base64 TEXT NOT NULL,
      PRIMARY KEY (video_id, chunk_index)
    )
  `).run();
}

export function maskCustomerLabel(name, areaOrPin) {
  const parts = String(name || 'Customer').trim().split(/\s+/);
  const first = parts[0] || 'Customer';
  const lastInitial = parts[1] ? `${parts[1][0].toUpperCase()}.` : '';
  const loc = String(areaOrPin || '').trim().slice(0, 24);
  return `${first}${lastInitial ? ` ${lastInitial}` : ''}${loc ? ` (${loc})` : ''}`;
}

export function parseDiscountCalculation(discountText, subtotal = 0, shippingFee = 0) {
  const text = String(discountText || '').trim();
  const lower = text.toLowerCase();
  const sub = Math.max(0, Number(subtotal) || 0);
  const ship = Math.max(0, Number(shippingFee) || 0);

  if (lower.includes('free shipping') || lower.includes('free delivery')) {
    return { discountAmount: 0, shippingDiscount: ship };
  }

  const pctMatch = text.match(/(\d+(?:\.\d+)?)\s*%/);
  if (pctMatch) {
    const pct = Math.min(80, Math.max(0, Number(pctMatch[1]) || 0));
    const amt = Math.round((sub * pct) / 100);
    return { discountAmount: Math.min(sub, amt), shippingDiscount: 0 };
  }

  const cleanedText = text.replace(/\bon\s+(?:min(?:imum)?\s+)?(?:₹|rs\.?|inr)\s*\d+[\d,]*/gi, '');
  const flatMatch = cleanedText.match(/(?:₹|rs\.?|inr)\s*(\d+)/i) || cleanedText.match(/\b(\d{2,5})\b/);
  if (flatMatch) {
    const flat = Math.max(0, Number(flatMatch[1]) || 0);
    return { discountAmount: Math.min(sub, flat), shippingDiscount: 0 };
  }

  return { discountAmount: 0, shippingDiscount: 0 };
}

export async function lookupAndCalculatePromo(db, rawCode, subtotal = 0, shippingFee = 0) {
  const code = String(rawCode || '').trim().toUpperCase().slice(0, 30);
  if (!code) return null;

  await ensureMarketingAndReferralTables(db);
  const todayIso = new Date().toISOString().slice(0, 10);

  const deal = await db
    .prepare(
      `SELECT id, creator_name, handle, promo_code, discount_offer, deal_status, reward_per_referral, commission_pct
       FROM creator_deals
       WHERE UPPER(promo_code) = ? AND deal_status = 'Active'
       ORDER BY id DESC LIMIT 1`
    )
    .bind(code)
    .first();

  const promo = await db
    .prepare(
      `SELECT id, title, promo_code, discount_text, valid_till, active
       FROM promotions
       WHERE UPPER(promo_code) = ? AND active = 1
       ORDER BY id DESC LIMIT 1`
    )
    .bind(code)
    .first();

  if (promo) {
    if (promo.valid_till && promo.valid_till < todayIso) {
      throw new Error(`Promo code "${code}" expired on ${promo.valid_till}.`);
    }
    const calc = parseDiscountCalculation(promo.discount_text, subtotal, shippingFee);
    return {
      valid: true,
      source: deal ? 'creator' : 'promo',
      creatorDealId: deal ? deal.id : null,
      code: promo.promo_code,
      title: deal ? `${deal.creator_name} (${deal.handle})` : promo.title,
      discountText: promo.discount_text,
      discountAmount: calc.discountAmount,
      shippingDiscount: calc.shippingDiscount
    };
  }

  if (deal) {
    const calc = parseDiscountCalculation(deal.discount_offer, subtotal, shippingFee);
    return {
      valid: true,
      source: 'creator',
      creatorDealId: deal.id,
      code: deal.promo_code,
      title: `${deal.creator_name} (${deal.handle})`,
      discountText: deal.discount_offer || 'Creator Referral Applied',
      discountAmount: calc.discountAmount,
      shippingDiscount: calc.shippingDiscount
    };
  }

  throw new Error(`Promo / referral code "${code}" is invalid or inactive.`);
}

export async function recordReferralEvent(
  db,
  { promoCode, eventType, refCodeId = '', customerName = '', areaOrPin = '', grossAmount = 0 }
) {
  const code = String(promoCode || '').trim().toUpperCase().slice(0, 30);
  if (!code) return null;

  await ensureMarketingAndReferralTables(db);
  const deal = await db
    .prepare(
      `SELECT id, creator_name, promo_code, reward_per_referral, commission_pct, deal_status
       FROM creator_deals
       WHERE UPPER(promo_code) = ? AND deal_status = 'Active'
       ORDER BY id DESC LIMIT 1`
    )
    .bind(code)
    .first();

  if (!deal) return null;

  const isConversion = eventType === 'order' || eventType === 'booking';
  const gross = Math.max(0, Math.round(Number(grossAmount) || 0));
  const fixedReward = Math.max(0, Number(deal.reward_per_referral) || 0);
  const commPct = Math.max(0, Number(deal.commission_pct) || 0);
  const rewardAmount = isConversion
    ? fixedReward + (eventType === 'order' ? Math.round((gross * commPct) / 100) : 0)
    : 0;

  const createdAt = new Date().toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  const customerLabel = isConversion ? maskCustomerLabel(customerName, areaOrPin) : 'Website Visitor';
  const status = isConversion ? 'Confirmed' : 'Tracked';

  await db
    .prepare(
      `INSERT INTO referral_events (
        creator_deal_id, creator_name, promo_code, event_type, ref_code_id,
        customer_label, gross_amount, reward_amount, status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      deal.id,
      deal.creator_name,
      deal.promo_code,
      String(eventType || 'code_applied').slice(0, 30),
      String(refCodeId || '').slice(0, 40),
      customerLabel,
      gross,
      rewardAmount,
      status,
      createdAt
    )
    .run();

  return { creatorDealId: deal.id, rewardAmount, status };
}

export async function cancelReferralEvent(db, refCodeId) {
  const ref = String(refCodeId || '').trim();
  if (!ref) return;
  await ensureMarketingAndReferralTables(db);
  await db
    .prepare("UPDATE referral_events SET status = 'Cancelled' WHERE ref_code_id = ? AND status != 'Paid'")
    .bind(ref)
    .run();
}
