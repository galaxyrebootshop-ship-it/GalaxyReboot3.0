// functions/_lib/rate-limit.js
// Lightweight D1-backed sliding/fixed window rate limiter for Cloudflare Pages Functions.

export async function checkRateLimit(db, bucketKey, maxHits = 15, windowMs = 10 * 60 * 1000) {
  if (!db) return { allowed: true, retryAfterSec: 0 };
  try {
    await db
      .prepare(
        'CREATE TABLE IF NOT EXISTS rate_limits (key TEXT PRIMARY KEY, count INTEGER NOT NULL, reset_at INTEGER NOT NULL)'
      )
      .run();

    const now = Date.now();
    const row = await db
      .prepare('SELECT count, reset_at FROM rate_limits WHERE key = ?')
      .bind(bucketKey)
      .first();

    if (!row || Number(row.reset_at) <= now) {
      await db
        .prepare('INSERT OR REPLACE INTO rate_limits (key, count, reset_at) VALUES (?, 1, ?)')
        .bind(bucketKey, now + windowMs)
        .run();
      return { allowed: true, retryAfterSec: 0 };
    }

    if (Number(row.count) >= maxHits) {
      const retryAfterSec = Math.max(1, Math.ceil((Number(row.reset_at) - now) / 1000));
      return { allowed: false, retryAfterSec };
    }

    await db
      .prepare('UPDATE rate_limits SET count = count + 1 WHERE key = ?')
      .bind(bucketKey)
      .run();
    return { allowed: true, retryAfterSec: 0 };
  } catch {
    return { allowed: true, retryAfterSec: 0 };
  }
}

export function getClientIp(request) {
  return String(
    request.headers.get('CF-Connecting-IP') ||
      request.headers.get('X-Forwarded-For') ||
      'unknown'
  )
    .split(',')[0]
    .trim()
    .slice(0, 64);
}
