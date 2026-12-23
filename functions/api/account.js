// functions/api/account.js
import { ensureAuthTables, getSessionUser } from '../_lib/auth.js';

export async function onRequestGet({ request, env }) {
  try {
    await ensureAuthTables(env.DB);
    const user = await getSessionUser(request, env);
    if (!user) {
      return Response.json({ ok: true, authenticated: false, user: null, cart: [], orders: [], bookings: [] });
    }

    const cartRow = await env.DB.prepare('SELECT items_json FROM user_carts WHERE user_id = ?')
      .bind(user.id)
      .first();

    let cart = [];
    try {
      const parsed = JSON.parse(cartRow?.items_json || '[]');
      if (Array.isArray(parsed)) cart = parsed;
    } catch {}

    let orders = [];
    const hasPhone = String(user.phone || '').length >= 10;
    try {
      const { results } = hasPhone
        ? await env.DB.prepare(
            `SELECT order_code, customer_name, phone, address, pincode, delivery_mode,
                    payment_method, payment_status, razorpay_payment_id, items_json, subtotal, shipping_fee,
                    installation_fee, total, status, tracking_id, notes, created_at
             FROM orders
             WHERE (user_id = ? OR phone LIKE ?) AND status != 'Awaiting Payment'
             ORDER BY id DESC
             LIMIT 50`
          )
            .bind(user.id, `%${user.phone}`)
            .all()
        : await env.DB.prepare(
            `SELECT order_code, customer_name, phone, address, pincode, delivery_mode,
                    payment_method, payment_status, razorpay_payment_id, items_json, subtotal, shipping_fee,
                    installation_fee, total, status, tracking_id, notes, created_at
             FROM orders
             WHERE user_id = ? AND status != 'Awaiting Payment'
             ORDER BY id DESC
             LIMIT 50`
          )
            .bind(user.id)
            .all();
      orders = (results || []).map((o) => {
        let items = [];
        try {
          items = JSON.parse(o.items_json || '[]');
        } catch {}
        return { ...o, items };
      });
    } catch {
      // orders table may not exist yet on first boot
    }

    let bookings = [];
    try {
      const { results: bkRows } = hasPhone
        ? await env.DB.prepare(
            `SELECT booking_code, area, device_type, service_needed, visit_mode, preferred_date, preferred_slot, promo_code, status, created_at
             FROM bookings
             WHERE user_id = ? OR phone LIKE ?
             ORDER BY id DESC
             LIMIT 50`
          )
            .bind(user.id, `%${user.phone}`)
            .all()
        : await env.DB.prepare(
            `SELECT booking_code, area, device_type, service_needed, visit_mode, preferred_date, preferred_slot, promo_code, status, created_at
             FROM bookings
             WHERE user_id = ?
             ORDER BY id DESC
             LIMIT 50`
          )
            .bind(user.id)
            .all();
      bookings = bkRows || [];
    } catch {}

    return Response.json({
      ok: true,
      authenticated: true,
      user,
      cart,
      orders,
      bookings
    });
  } catch (err) {
    return Response.json({ ok: false, error: err.message || 'Could not load account.' }, { status: 500 });
  }
}

export async function onRequestPut({ request, env }) {
  try {
    await ensureAuthTables(env.DB);
    const user = await getSessionUser(request, env);
    if (!user) {
      return Response.json({ ok: false, error: 'Please log in first.' }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const name = String(body.name || user.name).trim();
    const email = String(body.email ?? user.email ?? '').trim();
    const defaultAddress = String(body.default_address ?? user.default_address ?? '').trim();
    const defaultPincode = String(body.default_pincode ?? user.default_pincode ?? '').trim();

    if (!name) {
      return Response.json({ ok: false, error: 'Name cannot be empty.' }, { status: 400 });
    }
    if (defaultPincode && !/^\d{6}$/.test(defaultPincode)) {
      return Response.json({ ok: false, error: 'PIN code must be 6 digits.' }, { status: 400 });
    }

    await env.DB.prepare(
      'UPDATE users SET name = ?, email = ?, default_address = ?, default_pincode = ? WHERE id = ?'
    )
      .bind(name, email, defaultAddress, defaultPincode, user.id)
      .run();

    return Response.json({
      ok: true,
      user: {
        ...user,
        name,
        email,
        default_address: defaultAddress,
        default_pincode: defaultPincode
      }
    });
  } catch (err) {
    return Response.json({ ok: false, error: err.message || 'Could not update profile.' }, { status: 500 });
  }
}
