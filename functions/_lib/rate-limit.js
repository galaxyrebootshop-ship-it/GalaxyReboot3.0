// functions/_lib/rate-limit.js
// Lightweight D1-backed sliding-window rate limiter & shared security helpers.

export function getClientIp(request) {
  const cfIp = request.headers.get('CF-Connecting-IP');
  if (cfIp) return cfIp.trim().slice(0, 64);
  const xff = request.headers.get('X-Forwarded-For') || '';
  return xff.split(',')[0].trim().slice(0, 64) || 'unknown';
}

export function constantTimeEqual(a, b) {
  const s1 = String(a || '');
  const s2 = String(b || '');
  if (!s1 || s1.length !== s2.length) return false;
  let diff = 0;
  for (let i = 0; i < s1.length; i += 1) {
    diff |= s1.charCodeAt(i) ^ s2.charCodeAt(i);
  }
  return diff === 0;
}

export async function ensureRateLimitTable(db) {
  await db.prepare(`
    CREATE TABLE IF NOT EXISTS auth_rate_limits (
      rate_key TEXT PRIMARY KEY,
      hits INTEGER NOT NULL DEFAULT 0,
      window_start INTEGER NOT NULL
    )
  `).run();
}

/**
 * Checks and increments a rate limit counter in D1.
 * Returns { allowed: boolean, remaining: number, retryAfterSec: number }.
 */
export async function checkRateLimit(db, { scope, key, windowSeconds = 600, maxAttempts = 15 }) {
  if (!db) return { allowed: true, remaining: maxAttempts, retryAfterSec: 0 };
  try {
    await ensureRateLimitTable(db);
    const nowSec = Math.floor(Date.now() / 1000);
    const rateKey = `${String(scope)}:${String(key || 'anon').slice(0, 120)}`;
    const row = await db
      .prepare('SELECT hits, window_start FROM auth_rate_limits WHERE rate_key = ?')
      .bind(rateKey)
      .first();

    if (!row || nowSec - Number(row.window_start) >= windowSeconds) {
      await db
        .prepare(
          `INSERT INTO auth_rate_limits (rate_key, hits, window_start)
           VALUES (?, 1, ?)
           ON CONFLICT(rate_key) DO UPDATE SET hits = 1, window_start = excluded.window_start`
        )
        .bind(rateKey, nowSec)
        .run();
      return { allowed: true, remaining: Math.max(0, maxAttempts - 1), retryAfterSec: 0 };
    }

    const currentHits = Number(row.hits) || 0;
    if (currentHits >= maxAttempts) {
      const retryAfterSec = Math.max(1, windowSeconds - (nowSec - Number(row.window_start)));
      return { allowed: false, remaining: 0, retryAfterSec };
    }

    await db
      .prepare('UPDATE auth_rate_limits SET hits = hits + 1 WHERE rate_key = ?')
      .bind(rateKey)
      .run();

    return {
      allowed: true,
      remaining: Math.max(0, maxAttempts - (currentHits + 1)),
      retryAfterSec: 0
    };
  } catch {
    return { allowed: true, remaining: maxAttempts, retryAfterSec: 0 };
  }
}
