// functions/api/customers.js
// Owner-only customer directory so the owner can view logged-in customers and phone numbers.
import { ensureAuthTables, getOtpProviderStatus } from '../_lib/auth.js';
import { isOwnerApiAuthorized } from '../_lib/owner-auth.js';

export async function onRequestGet({ request, env }) {
  if (!(await isOwnerApiAuthorized(request, env))) {
    return Response.json({ ok: false, error: 'Owner authorization required.' }, { status: 401 });
  }

  try {
    await ensureAuthTables(env.DB);
    const { results: users } = await env.DB.prepare(
      `SELECT id, name, phone, email, default_address, default_pincode, phone_verified, last_login_at, created_at
       FROM users
       ORDER BY COALESCE(NULLIF(last_login_at, ''), created_at) DESC, id DESC
       LIMIT 300`
    ).all();

    let orderRows = [];
    try {
      const ordRes = await env.DB.prepare(
        'SELECT user_id, phone, total FROM orders'
      ).all();
      orderRows = ordRes.results || [];
    } catch {}

    const statsByUserId = new Map();
    const statsByPhone = new Map();
    for (const o of orderRows) {
      const total = Number(o.total) || 0;
      if (o.user_id) {
        const cur = statsByUserId.get(o.user_id) || { count: 0, spent: 0 };
        cur.count += 1;
        cur.spent += total;
        statsByUserId.set(o.user_id, cur);
      }
      const p10 = String(o.phone || '').replace(/\D/g, '').slice(-10);
      if (p10) {
        const curP = statsByPhone.get(p10) || { count: 0, spent: 0 };
        curP.count += 1;
        curP.spent += total;
        statsByPhone.set(p10, curP);
      }
    }

    const customers = (users || []).map((u) => {
      const stat = statsByUserId.get(u.id) || statsByPhone.get(u.phone) || { count: 0, spent: 0 };
      return {
        ...u,
        order_count: stat.count,
        total_spent: stat.spent
      };
    });

    let loginLogs = [];
    try {
      const logRes = await env.DB.prepare(
        `SELECT id, user_id, name, phone, event_type, otp_used, ip_address, user_agent, created_at
         FROM customer_login_logs
         ORDER BY id DESC
         LIMIT 100`
      ).all();
      loginLogs = logRes.results || [];
    } catch {}

    return Response.json({
      ok: true,
      otpStatus: getOtpProviderStatus(env),
      customers,
      loginLogs
    });
  } catch (err) {
    return Response.json({ ok: false, error: err.message || 'Could not load customers.' }, { status: 500 });
  }
}
