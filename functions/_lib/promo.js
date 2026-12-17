// functions/_lib/promo.js
// Shared promo & content-creator code validation + discount calculator.

async function ensurePromoTablesExist(db) {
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
      discount_offer TEXT DEFAULT '',
      payout_deal TEXT DEFAULT '',
      deal_status TEXT NOT NULL DEFAULT 'Outreach',
      deliverables TEXT DEFAULT '',
      post_link TEXT DEFAULT '',
      created_at TEXT NOT NULL
    )
  `).run();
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

  const flatMatch = text.match(/(?:₹|rs\.?|inr)\s*(\d+)/i) || text.match(/\b(\d{2,5})\b/);
  if (flatMatch) {
    const flat = Math.max(0, Number(flatMatch[1]) || 0);
    return { discountAmount: Math.min(sub, flat), shippingDiscount: 0 };
  }

  return { discountAmount: 0, shippingDiscount: 0 };
}

export async function lookupAndCalculatePromo(db, rawCode, subtotal = 0, shippingFee = 0) {
  const code = String(rawCode || '').trim().toUpperCase().slice(0, 30);
  if (!code) return null;

  await ensurePromoTablesExist(db);
  const todayIso = new Date().toISOString().slice(0, 10);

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
      source: 'promo',
      code: promo.promo_code,
      title: promo.title,
      discountText: promo.discount_text,
      discountAmount: calc.discountAmount,
      shippingDiscount: calc.shippingDiscount
    };
  }

  const deal = await db
    .prepare(
      `SELECT id, creator_name, handle, promo_code, discount_offer, deal_status
       FROM creator_deals
       WHERE UPPER(promo_code) = ? AND deal_status = 'Active'
       ORDER BY id DESC LIMIT 1`
    )
    .bind(code)
    .first();

  if (deal) {
    const calc = parseDiscountCalculation(deal.discount_offer, subtotal, shippingFee);
    return {
      valid: true,
      source: 'creator',
      code: deal.promo_code,
      title: `${deal.creator_name} (${deal.handle})`,
      discountText: deal.discount_offer || 'Creator Referral Applied',
      discountAmount: calc.discountAmount,
      shippingDiscount: calc.shippingDiscount
    };
  }

  throw new Error(`Promo code "${code}" is invalid or inactive.`);
}
