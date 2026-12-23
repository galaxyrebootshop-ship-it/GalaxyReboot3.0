// functions/api/orders.js
import { getSessionUser } from '../_lib/auth.js';
import {
  notifyCustomerOrderPlaced,
  notifyCustomerOrderUpdated,
  notifyOwnerNewOrder
} from '../_lib/notifications.js';
import { isOwnerApiAuthorized } from '../_lib/owner-auth.js';
import { ensureProductsTableAndColumns } from '../_lib/product-schema.js';
import { cancelReferralEvent, lookupAndCalculatePromo, recordReferralEvent } from '../_lib/promo.js';
import { checkRateLimit, getClientIp } from '../_lib/rate-limit.js';
import {
  captureAuthorizedRazorpayPayment,
  createRazorpayRemoteOrder,
  fetchRazorpayOrderPayments,
  verifyRazorpaySignature
} from '../_lib/razorpay.js';
import { ensureSellerTables } from '../_lib/seller-auth.js';
import {
  CATEGORY_TO_TIER,
  PARCEL_TIERS,
  computeParcelProfile,
  computeShippingQuote,
  getSameDayZoneInfo,
  isWestBengalPincode
} from '../_lib/shipping.js';

export async function ensureOrdersTable(db) {
  await db.prepare(`
    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_code TEXT NOT NULL UNIQUE,
      user_id INTEGER DEFAULT NULL,
      customer_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      address TEXT NOT NULL,
      pincode TEXT NOT NULL,
      delivery_mode TEXT NOT NULL,
      payment_method TEXT NOT NULL,
      payment_status TEXT NOT NULL DEFAULT 'Pending',
      razorpay_order_id TEXT DEFAULT '',
      razorpay_payment_id TEXT DEFAULT '',
      razorpay_signature TEXT DEFAULT '',
      items_json TEXT NOT NULL,
      subtotal INTEGER NOT NULL,
      shipping_fee INTEGER NOT NULL DEFAULT 0,
      promo_code TEXT DEFAULT '',
      discount_amount INTEGER NOT NULL DEFAULT 0,
      installation_fee INTEGER NOT NULL DEFAULT 0,
      shipping_meta TEXT DEFAULT '',
      total INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'New',
      tracking_id TEXT DEFAULT '',
      notes TEXT DEFAULT '',
      spec_notes TEXT DEFAULT '',
      created_at TEXT NOT NULL
    )
  `).run();
  try {
    await db.prepare('ALTER TABLE orders ADD COLUMN user_id INTEGER DEFAULT NULL').run();
  } catch {}
  try {
    await db.prepare("ALTER TABLE orders ADD COLUMN promo_code TEXT DEFAULT ''").run();
  } catch {}
  try {
    await db.prepare('ALTER TABLE orders ADD COLUMN discount_amount INTEGER NOT NULL DEFAULT 0').run();
  } catch {}
  try {
    await db.prepare("ALTER TABLE orders ADD COLUMN razorpay_signature TEXT DEFAULT ''").run();
  } catch {}
  try {
    await db.prepare("ALTER TABLE orders ADD COLUMN shipping_meta TEXT DEFAULT ''").run();
  } catch {}
  try {
    await db.prepare('ALTER TABLE orders ADD COLUMN installation_fee INTEGER NOT NULL DEFAULT 0').run();
  } catch {}
  try {
    await db.prepare("ALTER TABLE orders ADD COLUMN spec_notes TEXT DEFAULT ''").run();
  } catch {}
}

function isNearbyPincode(pincode) {
  return getSameDayZoneInfo(pincode).eligible;
}

async function resolveCityState(pincode) {
  const cleanPin = String(pincode || '').trim();
  try {
    const res = await fetch(`https://api.postalpincode.in/pincode/${encodeURIComponent(cleanPin)}`);
    const json = await res.json();
    const po = json && json[0] && json[0].PostOffice && json[0].PostOffice[0];
    if (po) {
      return {
        city: po.District || 'Kalyani',
        state: po.State || 'West Bengal'
      };
    }
  } catch {}
  if (isNearbyPincode(cleanPin)) return { city: 'Kalyani', state: 'West Bengal' };
  if (isWestBengalPincode(cleanPin)) return { city: 'Kolkata', state: 'West Bengal' };
  const p2 = cleanPin.slice(0, 2);
  const stateMap = {
    '11': ['New Delhi', 'Delhi'],
    '12': ['Gurugram', 'Haryana'],
    '14': ['Ludhiana', 'Punjab'],
    '20': ['Noida', 'Uttar Pradesh'],
    '22': ['Lucknow', 'Uttar Pradesh'],
    '30': ['Jaipur', 'Rajasthan'],
    '38': ['Ahmedabad', 'Gujarat'],
    '40': ['Mumbai', 'Maharashtra'],
    '41': ['Pune', 'Maharashtra'],
    '50': ['Hyderabad', 'Telangana'],
    '56': ['Bengaluru', 'Karnataka'],
    '60': ['Chennai', 'Tamil Nadu'],
    '68': ['Kochi', 'Kerala'],
    '75': ['Bhubaneswar', 'Odisha'],
    '78': ['Guwahati', 'Assam'],
    '80': ['Patna', 'Bihar'],
    '83': ['Ranchi', 'Jharkhand']
  };
  if (stateMap[p2]) return { city: stateMap[p2][0], state: stateMap[p2][1] };
  return { city: `PIN-${cleanPin}`, state: 'India' };
}

async function getShiprocketToken(env) {
  try {
    await env.DB.prepare('CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)').run();
    const row = await env.DB.prepare("SELECT value FROM settings WHERE key = 'shiprocket_token_json'").first();
    if (row?.value) {
      const parsed = JSON.parse(row.value);
      if (parsed.token && Number(parsed.exp) > Date.now() + 3600 * 1000) {
        return parsed.token;
      }
    }
  } catch {}

  const loginRes = await fetch('https://apiv2.shiprocket.in/v1/external/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: env.SHIPROCKET_EMAIL,
      password: env.SHIPROCKET_PASSWORD
    })
  });
  const loginData = await loginRes.json();
  if (!loginRes.ok || !loginData.token) {
    throw new Error(loginData.message || 'Shiprocket login failed.');
  }

  try {
    const exp = Date.now() + 8 * 24 * 60 * 60 * 1000;
    await env.DB.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('shiprocket_token_json', ?)")
      .bind(JSON.stringify({ token: loginData.token, exp }))
      .run();
  } catch {}
  return loginData.token;
}

async function pushOrderToShiprocket(env, orderRecord) {
  if (!env.SHIPROCKET_EMAIL || !env.SHIPROCKET_PASSWORD) {
    throw new Error('Add SHIPROCKET_EMAIL and SHIPROCKET_PASSWORD in Cloudflare Secrets to auto-push orders.');
  }

  const token = await getShiprocketToken(env);

  const parts = String(orderRecord.customer_name || 'Customer').trim().split(/\s+/);
  const firstName = parts[0] || 'Customer';
  const lastName = parts.slice(1).join(' ') || '.';
  const { city, state } = await resolveCityState(orderRecord.pincode);
  const items = Array.isArray(orderRecord.items)
    ? orderRecord.items
    : JSON.parse(orderRecord.items_json || '[]');
  const parcel = computeParcelProfile(items);

  const now = new Date();
  const orderDate = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}-${String(now.getUTCDate()).padStart(2, '0')} ${String(now.getUTCHours()).padStart(2, '0')}:${String(now.getUTCMinutes()).padStart(2, '0')}`;

  const createRes = await fetch('https://apiv2.shiprocket.in/v1/external/orders/create/adhoc', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      order_id: orderRecord.order_code,
      order_date: orderDate,
      pickup_location: env.SHIPROCKET_PICKUP_LOCATION || 'Primary',
      billing_customer_name: firstName,
      billing_last_name: lastName,
      billing_address: orderRecord.address,
      billing_city: city,
      billing_pincode: orderRecord.pincode,
      billing_state: state,
      billing_country: 'India',
      billing_email: env.SHIPROCKET_FALLBACK_EMAIL || 'galaxy.reboot.shop@gmail.com',
      billing_phone: String(orderRecord.phone || '').replace(/\D/g, '').slice(-10),
      shipping_is_billing: true,
      order_items: items.map((item) => ({
        name: item.name,
        sku: `GR-${item.id}`,
        units: item.qty,
        selling_price: item.price
      })),
      payment_method: orderRecord.payment_method === 'Cash on Delivery (COD)' ? 'COD' : 'Prepaid',
      sub_total: orderRecord.subtotal,
      shipping_charges: Number(orderRecord.shipping_fee || 0),
      total_discount: Number(orderRecord.discount_amount || 0),
      giftwrap_charges: Number(orderRecord.installation_fee || 0),
      length: parcel.dimensions.length,
      breadth: parcel.dimensions.breadth,
      height: parcel.dimensions.height,
      weight: parcel.dimensions.weight
    })
  });

  const createData = await createRes.json();
  if (!createRes.ok || !createData.order_id) {
    throw new Error(createData.message || 'Shiprocket rejected order creation.');
  }

  let trackingSummary = `SR-${createData.order_id}`;
  const shipmentId = createData.shipment_id;

  if (shipmentId) {
    try {
      const awbRes = await fetch('https://apiv2.shiprocket.in/v1/external/courier/assign/awb', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ shipment_id: shipmentId })
      });
      const awbData = await awbRes.json();
      const awbCode = awbData?.response?.data?.awb_code;
      const courierName = awbData?.response?.data?.courier_name;

      if (awbCode) {
        trackingSummary = courierName ? `${awbCode} (${courierName})` : String(awbCode);
        if (String(env.SHIPROCKET_AUTO_PICKUP || 'true').toLowerCase() === 'true') {
          await fetch('https://apiv2.shiprocket.in/v1/external/courier/generate/pickup', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({ shipment_id: [shipmentId] })
          }).catch(() => {});
        }
      } else {
        trackingSummary = `SR-${createData.order_id} / SHP-${shipmentId}`;
      }
    } catch {
      trackingSummary = `SR-${createData.order_id} / SHP-${shipmentId}`;
    }
  }

  return trackingSummary;
}

async function resolveVerifiedCart(db, rawItems) {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    throw new Error('Your cart is empty.');
  }

  await ensureProductsTableAndColumns(db);
  const verifiedItems = [];
  let subtotal = 0;
  let codAllowed = true;

  for (const item of rawItems) {
    const productId = Number(item.id);
    const qty = Math.min(20, Math.max(1, Math.round(Number(item.qty) || 1)));
    const product = await db.prepare(
      'SELECT id, name, category, price, stock, cod_available, free_shipping, weight_kg, seller_id, seller_name, approved FROM products WHERE id = ?'
    )
      .bind(productId)
      .first();

    if (!product || Number(product.approved ?? 1) === 0) {
      throw new Error(`Product #${productId} is no longer available.`);
    }
    if (Number(product.stock) < qty) {
      throw new Error(`Only ${product.stock} left in stock for "${product.name}".`);
    }
    if (Number(product.cod_available ?? 1) === 0) {
      codAllowed = false;
    }

    const lineTotal = Number(product.price) * qty;
    const isInHouse = !product.seller_id;
    const itemSpecNote = isInHouse ? String(item.spec_note || '').trim().slice(0, 220) : '';
    subtotal += lineTotal;
    verifiedItems.push({
      id: product.id,
      name: product.name,
      category: product.category || '',
      price: Number(product.price),
      weight_kg: Number(product.weight_kg || 0),
      free_shipping: Number(product.free_shipping || 0),
      qty,
      lineTotal,
      spec_note: itemSpecNote,
      seller_id: product.seller_id || null,
      seller_name: product.seller_name || ''
    });
  }

  return { verifiedItems, subtotal, codAllowed };
}

function formatOrderResponse(orderRow, itemsOverride = null) {
  let items = itemsOverride;
  if (!items) {
    try {
      items = JSON.parse(orderRow.items_json || '[]');
    } catch {
      items = [];
    }
  }
  return {
    order_code: orderRow.order_code,
    customer_name: orderRow.customer_name,
    phone: orderRow.phone,
    delivery_mode: orderRow.delivery_mode,
    payment_method: orderRow.payment_method,
    payment_status: orderRow.payment_status,
    razorpay_order_id: orderRow.razorpay_order_id || '',
    razorpay_payment_id: orderRow.razorpay_payment_id || '',
    tracking_id: orderRow.tracking_id || '',
    items,
    subtotal: Number(orderRow.subtotal || 0),
    shipping_fee: Number(orderRow.shipping_fee || 0),
    installation_fee: Number(orderRow.installation_fee || 0),
    promo_code: orderRow.promo_code || '',
    discount_amount: Number(orderRow.discount_amount || 0),
    total: Number(orderRow.total || 0),
    status: orderRow.status || 'New',
    spec_notes: orderRow.spec_notes || '',
    created_at: orderRow.created_at
  };
}

async function applyConfirmedOrderSideEffects(env, orderRow, options = {}) {
  const { strictStock = false } = options;
  let items = [];
  try {
    items = JSON.parse(orderRow.items_json || '[]');
  } catch {}

  // 1. Decrement product stock safely (with rollback of prior items if strictStock fails)
  const lowStockNames = [];
  const decremented = [];
  for (const item of items) {
    const stockRes = await env.DB.prepare(
      'UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?'
    )
      .bind(item.qty, item.id, item.qty)
      .run();
    if (!stockRes.meta || stockRes.meta.changes === 0) {
      if (strictStock) {
        for (const done of decremented) {
          await env.DB.prepare('UPDATE products SET stock = stock + ? WHERE id = ?')
            .bind(done.qty, done.id)
            .run()
            .catch(() => {});
        }
        throw new Error(`"${item.name}" just went out of stock.`);
      }
      lowStockNames.push(item.name);
    } else {
      decremented.push({ id: item.id, qty: item.qty });
    }
  }
  if (lowStockNames.length > 0) {
    const updatedNotes = [orderRow.notes, `[Stock Check Needed: ${lowStockNames.join(', ')}]`]
      .filter(Boolean)
      .join(' • ');
    await env.DB.prepare('UPDATE orders SET notes = ? WHERE id = ?')
      .bind(updatedNotes, orderRow.id)
      .run()
      .catch(() => {});
  }

  // 2. Creator referral ledger
  if (orderRow.promo_code) {
    try {
      await recordReferralEvent(env.DB, {
        promoCode: orderRow.promo_code,
        eventType: 'order',
        refCodeId: orderRow.order_code,
        customerName: orderRow.customer_name,
        areaOrPin: orderRow.pincode,
        grossAmount: Number(orderRow.subtotal || 0)
      });
    } catch {}
  }

  // 3. Partner shop payouts (guard against duplicate payout rows)
  const sellerItems = items.filter((i) => i.seller_id);
  if (sellerItems.length > 0) {
    try {
      await ensureSellerTables(env.DB);
      const existingPayout = await env.DB.prepare(
        'SELECT id FROM seller_payouts WHERE order_id = ? LIMIT 1'
      )
        .bind(orderRow.id)
        .first();

      if (!existingPayout) {
        for (const item of sellerItems) {
          const sellerRow = await env.DB.prepare(
            'SELECT id, shop_name, commission_pct FROM sellers WHERE id = ?'
          )
            .bind(item.seller_id)
            .first();
          const commPct = sellerRow ? Number(sellerRow.commission_pct ?? 8) : 8;
          const commAmt = Math.round((item.lineTotal * commPct) / 100);
          const netPayout = Math.max(0, item.lineTotal - commAmt);
          await env.DB.prepare(
            `INSERT INTO seller_payouts (
              order_id, order_code, seller_id, seller_name, item_name, qty,
              gross_amount, commission_pct, commission_amount, net_payout,
              fulfillment_status, payout_status, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'New', 'Pending', ?)`
          )
            .bind(
              orderRow.id,
              orderRow.order_code,
              item.seller_id,
              sellerRow?.shop_name || item.seller_name || 'Partner Shop',
              item.name,
              item.qty,
              item.lineTotal,
              commPct,
              commAmt,
              netPayout,
              orderRow.created_at
            )
            .run();
        }
      }
    } catch {}
  }

  // 4. Persist default address & clear saved cart for user
  if (orderRow.user_id) {
    try {
      await env.DB.prepare(
        `UPDATE users
         SET default_address = CASE WHEN COALESCE(default_address, '') = '' THEN ? ELSE default_address END,
             default_pincode = CASE WHEN COALESCE(default_pincode, '') = '' THEN ? ELSE default_pincode END
         WHERE id = ?`
      )
        .bind(orderRow.address, orderRow.pincode, orderRow.user_id)
        .run();
      await env.DB.prepare('UPDATE user_carts SET items_json = ?, updated_at = ? WHERE user_id = ?')
        .bind('[]', new Date().toISOString(), orderRow.user_id)
        .run();
    } catch {}
  }

  // 5. Push to courier automatically for prepaid / COD standard delivery (hold if awaiting in-house spec confirmation)
  const needsSpecConfirm =
    orderRow.status === 'Pending Spec Confirmation' ||
    Boolean(String(orderRow.spec_notes || '').trim()) ||
    items.some((i) => !i.seller_id && String(i.spec_note || '').trim());

  if (
    !needsSpecConfirm &&
    lowStockNames.length === 0 &&
    (orderRow.delivery_mode === 'Standard Delivery' || orderRow.delivery_mode === 'Shiprocket Standard Delivery') &&
    env.SHIPROCKET_EMAIL &&
    env.SHIPROCKET_PASSWORD &&
    (orderRow.payment_status === 'Paid (Online)' || orderRow.payment_status === 'COD Due') &&
    !orderRow.tracking_id
  ) {
    try {
      const trackingId = await pushOrderToShiprocket(env, {
        ...orderRow,
        items
      });
      await env.DB.prepare('UPDATE orders SET tracking_id = ?, status = ? WHERE id = ?')
        .bind(trackingId, 'Confirmed', orderRow.id)
        .run();
      orderRow.tracking_id = trackingId;
      orderRow.status = 'Confirmed';
    } catch {}
  }

  // 6. Send direct Owner Studio notification + Customer order confirmation notification
  try {
    await notifyOwnerNewOrder(env, orderRow, items);
    await notifyCustomerOrderPlaced(env, orderRow);
  } catch {}

  return orderRow;
}

export async function finalizePaidOrderByRzpOrderId(env, rzpOrderId, rzpPaymentId = '', rzpSignature = '') {
  const existing = await env.DB.prepare('SELECT * FROM orders WHERE razorpay_order_id = ?')
    .bind(rzpOrderId)
    .first();
  if (!existing) return null;

  // Atomic claim so simultaneous client callback & webhook only trigger side effects once
  const claim = await env.DB.prepare(
    `UPDATE orders
     SET payment_status = 'Paid (Online)',
         razorpay_payment_id = CASE WHEN ? != '' THEN ? ELSE razorpay_payment_id END,
         razorpay_signature = CASE WHEN ? != '' THEN ? ELSE razorpay_signature END,
         status = CASE WHEN status = 'Awaiting Payment' THEN (CASE WHEN COALESCE(spec_notes, '') != '' THEN 'Pending Spec Confirmation' ELSE 'New' END) ELSE status END
     WHERE id = ? AND payment_status != 'Paid (Online)'`
  )
    .bind(rzpPaymentId, rzpPaymentId, rzpSignature, rzpSignature, existing.id)
    .run();

  const updated = await env.DB.prepare('SELECT * FROM orders WHERE id = ?')
    .bind(existing.id)
    .first();

  if (claim.meta && claim.meta.changes === 1 && updated) {
    await applyConfirmedOrderSideEffects(env, updated, { strictStock: false });
    return await env.DB.prepare('SELECT * FROM orders WHERE id = ?').bind(existing.id).first();
  }

  return updated;
}

async function restoreOrderStock(db, itemsJson) {
  let items = [];
  try {
    items = JSON.parse(itemsJson || '[]');
  } catch {}
  if (!Array.isArray(items)) return;
  for (const item of items) {
    const id = Number(item?.id);
    const qty = Math.max(0, Math.floor(Number(item?.qty) || 0));
    if (id && qty > 0) {
      await db.prepare('UPDATE products SET stock = stock + ? WHERE id = ?').bind(qty, id).run();
    }
  }
}

export async function cancelPaidOrderRefund(db, rzpPaymentId) {
  const existing = await db.prepare('SELECT * FROM orders WHERE razorpay_payment_id = ?')
    .bind(rzpPaymentId)
    .first();
  if (!existing) return null;

  if (existing.status !== 'Cancelled' && existing.status !== 'Awaiting Payment') {
    await restoreOrderStock(db, existing.items_json);
    try {
      await cancelReferralEvent(db, existing.order_code);
    } catch {}
    try {
      await ensureSellerTables(db);
      await db.prepare(
        "UPDATE seller_payouts SET payout_status = 'Cancelled' WHERE order_id = ? AND payout_status != 'Paid'"
      ).bind(existing.id).run();
    } catch {}
  }

  await db.prepare(
    "UPDATE orders SET status = 'Cancelled', payment_status = 'Refunded' WHERE id = ?"
  )
    .bind(existing.id)
    .run();
  return existing;
}

export async function onRequestGet({ request, env }) {
  try {
    await ensureOrdersTable(env.DB);
    const url = new URL(request.url);

    if (await isOwnerApiAuthorized(request, env)) {
      const { results } = await env.DB.prepare(
        'SELECT * FROM orders ORDER BY id DESC LIMIT 200'
      ).all();
      const keyId = String(env.RAZORPAY_KEY_ID || '');
      const razorpayEnabled = Boolean(keyId && env.RAZORPAY_KEY_SECRET);
      return Response.json({
        ok: true,
        isAdmin: true,
        shiprocketEnabled: Boolean(env.SHIPROCKET_EMAIL && env.SHIPROCKET_PASSWORD),
        razorpayEnabled,
        razorpayMode: razorpayEnabled ? (keyId.startsWith('rzp_live_') ? 'live' : 'test') : 'off',
        razorpayWebhookConfigured: Boolean(env.RAZORPAY_WEBHOOK_SECRET),
        parcelTiers: PARCEL_TIERS,
        categoryToTier: CATEGORY_TO_TIER,
        orders: results || []
      });
    }

    const mine = url.searchParams.get('mine') === '1';
    if (mine) {
      const sessionUser = await getSessionUser(request, env);
      if (!sessionUser) {
        return Response.json({ ok: false, error: 'Sign in required.' }, { status: 401 });
      }
      const hasPhone = String(sessionUser.phone || '').length >= 10;
      const { results } = hasPhone
        ? await env.DB.prepare(
            `SELECT * FROM orders
             WHERE (user_id = ? OR phone LIKE ?) AND status != 'Awaiting Payment'
             ORDER BY id DESC LIMIT 30`
          )
            .bind(sessionUser.id, `%${sessionUser.phone}`)
            .all()
        : await env.DB.prepare(
            `SELECT * FROM orders
             WHERE user_id = ? AND status != 'Awaiting Payment'
             ORDER BY id DESC LIMIT 30`
          )
            .bind(sessionUser.id)
            .all();
      return Response.json({
        ok: true,
        orders: (results || []).map((row) => formatOrderResponse(row))
      });
    }

    const orderCode = (url.searchParams.get('order_code') || '').trim().toUpperCase();
    const phone = (url.searchParams.get('phone') || '').replace(/\D/g, '').slice(-10);
    if (!orderCode) {
      return Response.json({ ok: false, error: 'Missing Order ID.' }, { status: 400 });
    }

    let order = null;
    if (phone.length >= 10) {
      const rl = await checkRateLimit(env.DB, `track:${getClientIp(request)}`, 20, 10 * 60 * 1000);
      if (!rl.allowed) {
        return Response.json(
          { ok: false, error: `Too many tracking requests. Try again in ${rl.retryAfterSec}s.` },
          { status: 429 }
        );
      }
      order = await env.DB.prepare(
        'SELECT * FROM orders WHERE order_code = ? AND phone LIKE ?'
      )
        .bind(orderCode, `%${phone}`)
        .first();
    } else {
      const sessionUser = await getSessionUser(request, env);
      if (sessionUser) {
        const hasPhone = String(sessionUser.phone || '').length >= 10;
        order = hasPhone
          ? await env.DB.prepare(
              'SELECT * FROM orders WHERE order_code = ? AND (user_id = ? OR phone LIKE ?)'
            )
              .bind(orderCode, sessionUser.id, `%${sessionUser.phone}`)
              .first()
          : await env.DB.prepare('SELECT * FROM orders WHERE order_code = ? AND user_id = ?')
              .bind(orderCode, sessionUser.id)
              .first();
      } else {
        return Response.json({ ok: false, error: 'Enter your 10-digit mobile number to track this order.' }, { status: 401 });
      }
    }

    if (!order) {
      return Response.json({ ok: false, error: 'Order not found. Check Order ID and phone number.' }, { status: 404 });
    }
    return Response.json({ ok: true, order: formatOrderResponse(order) });
  } catch (err) {
    return Response.json({ ok: false, error: err.message || 'Database error' }, { status: 500 });
  }
}

export async function onRequestPost({ request, env }) {
  try {
    await ensureOrdersTable(env.DB);
    const data = await request.json().catch(() => ({}));

    // Admin action 1: Push an existing order to Shiprocket
    if (data.action === 'push_shiprocket') {
      if (!(await isOwnerApiAuthorized(request, env))) {
        return Response.json({ ok: false, error: 'Owner authorization required.' }, { status: 401 });
      }
      const id = Number(data.id);
      const orderRow = await env.DB.prepare('SELECT * FROM orders WHERE id = ?').bind(id).first();
      if (!orderRow) {
        return Response.json({ ok: false, error: 'Order not found.' }, { status: 404 });
      }
      const trackingId = await pushOrderToShiprocket(env, orderRow);
      await env.DB.prepare('UPDATE orders SET tracking_id = ?, status = ? WHERE id = ?')
        .bind(trackingId, 'Confirmed', id)
        .run();
      try {
        const updatedOrder = await env.DB.prepare('SELECT * FROM orders WHERE id = ?').bind(id).first();
        if (updatedOrder) await notifyCustomerOrderUpdated(env, updatedOrder);
      } catch {}
      return Response.json({ ok: true, tracking_id: trackingId });
    }

    // Admin action 2: Re-check payment status with Razorpay API directly
    if (data.action === 'reconcile_razorpay') {
      if (!(await isOwnerApiAuthorized(request, env))) {
        return Response.json({ ok: false, error: 'Owner authorization required.' }, { status: 401 });
      }
      const id = Number(data.id);
      const orderRow = await env.DB.prepare('SELECT * FROM orders WHERE id = ?').bind(id).first();
      if (!orderRow || !orderRow.razorpay_order_id) {
        return Response.json({ ok: false, error: 'This order does not have a Razorpay Order ID.' }, { status: 400 });
      }
      const payments = await fetchRazorpayOrderPayments(env, orderRow.razorpay_order_id);
      const captured = payments.find((p) => p.status === 'captured');
      if (captured) {
        const finalized = await finalizePaidOrderByRzpOrderId(env, orderRow.razorpay_order_id, captured.id);
        return Response.json({
          ok: true,
          status: 'captured',
          message: `Payment ${captured.id} confirmed!`,
          order: finalized
        });
      }
      const authorized = payments.find((p) => p.status === 'authorized');
      if (authorized) {
        await captureAuthorizedRazorpayPayment(env, authorized.id, Number(orderRow.total) * 100);
        const finalized = await finalizePaidOrderByRzpOrderId(env, orderRow.razorpay_order_id, authorized.id);
        return Response.json({
          ok: true,
          status: 'captured',
          message: `Authorized payment ${authorized.id} captured & order confirmed!`,
          order: finalized
        });
      }
      const refunded = payments.find((p) => p.status === 'refunded');
      if (refunded) {
        await cancelPaidOrderRefund(env.DB, refunded.id);
        return Response.json({ ok: true, status: 'refunded', message: 'Payment was refunded in Razorpay.' });
      }
      if (payments.some((p) => p.status === 'failed') && orderRow.payment_status === 'Awaiting Online Payment') {
        await env.DB.prepare("UPDATE orders SET payment_status = 'Payment Failed' WHERE id = ?")
          .bind(orderRow.id)
          .run();
        return Response.json({ ok: true, status: 'failed', message: 'Customer payment attempt failed in Razorpay.' });
      }
      return Response.json({
        ok: true,
        status: 'pending',
        message: 'No captured payment found yet for this Razorpay Order.'
      });
    }

    const sessionUser = await getSessionUser(request, env);
    if (!sessionUser) {
      return Response.json(
        { ok: false, requiresAuth: true, error: 'Please sign in with your mobile number to place an order.' },
        { status: 401 }
      );
    }

    const rzpOrderId = String(data.razorpay_order_id || '').trim();
    const rzpPaymentId = String(data.razorpay_payment_id || '').trim();
    const rzpSignature = String(data.razorpay_signature || '').trim();

    // Fast path: finalize an already-drafted Razorpay order after client checkout handler succeeds
    if (data.action !== 'create_razorpay_order' && (rzpPaymentId || rzpOrderId || rzpSignature)) {
      if (!rzpPaymentId || !rzpOrderId || !rzpSignature) {
        return Response.json({ ok: false, error: 'Incomplete Razorpay payment verification details.' }, { status: 400 });
      }
      if (!env.RAZORPAY_KEY_SECRET) {
        return Response.json({ ok: false, error: 'Razorpay verification secret missing.' }, { status: 500 });
      }
      const valid = await verifyRazorpaySignature(
        rzpOrderId,
        rzpPaymentId,
        rzpSignature,
        env.RAZORPAY_KEY_SECRET
      );
      if (!valid) {
        return Response.json({ ok: false, error: 'Payment signature verification failed.' }, { status: 400 });
      }

      // Prevent payment replay across different orders
      const reused = await env.DB.prepare('SELECT * FROM orders WHERE razorpay_payment_id = ?')
        .bind(rzpPaymentId)
        .first();
      if (reused) {
        if (reused.razorpay_order_id === rzpOrderId && Number(reused.user_id) === Number(sessionUser.id)) {
          return Response.json({ ok: true, order: formatOrderResponse(reused) }, { status: 200 });
        }
        return Response.json({ ok: false, error: 'This Razorpay payment has already been claimed.' }, { status: 409 });
      }

      const finalizedExisting = await finalizePaidOrderByRzpOrderId(
        env,
        rzpOrderId,
        rzpPaymentId,
        rzpSignature
      );
      if (!finalizedExisting) {
        return Response.json(
          { ok: false, error: 'Order draft not found for this Razorpay Order ID.' },
          { status: 400 }
        );
      }
      return Response.json({ ok: true, order: formatOrderResponse(finalizedExisting) }, { status: 201 });
    }

    const deliveryMode =
      data.deliveryMode === 'Same-Day Bike Delivery'
        ? 'Same-Day Bike Delivery'
        : 'Standard Delivery';
    const wantInstall = Boolean(data.wantInstall);
    const paymentMethod = String(data.paymentMethod || 'UPI / Instant QR').slice(0, 60);
    const pincode = String(data.pincode || '').trim().slice(0, 10);
    const customerName = String(data.customerName || '').trim().slice(0, 80);
    const phone = String(data.phone || '').trim().slice(0, 20);
    const address = String(data.address || '').trim().slice(0, 300);
    const notes = String(data.notes || '').trim().slice(0, 300);

    if (!customerName || phone.replace(/\D/g, '').length < 10) {
      return Response.json({ ok: false, error: 'Please enter a valid name and 10-digit mobile number.' }, { status: 400 });
    }
    if (!address || !/^\d{6}$/.test(pincode)) {
      return Response.json({ ok: false, error: 'Please enter full delivery address and a 6-digit PIN code.' }, { status: 400 });
    }

    const { verifiedItems, subtotal, codAllowed } = await resolveVerifiedCart(env.DB, data.items);
    const hasInHouseItem = verifiedItems.some((i) => !i.seller_id);
    const perItemSpecParts = verifiedItems
      .filter((i) => !i.seller_id && i.spec_note)
      .map((i) => `${i.name}: ${i.spec_note}`);
    const rawSpecNotes = hasInHouseItem ? String(data.specNotes || '').trim().slice(0, 450) : '';
    const mergedSpecSet = [];
    perItemSpecParts.forEach((p) => {
      if (!mergedSpecSet.includes(p)) mergedSpecSet.push(p);
    });
    if (rawSpecNotes && !mergedSpecSet.some((p) => p.includes(rawSpecNotes))) {
      mergedSpecSet.push(rawSpecNotes);
    }
    const specNotes = mergedSpecSet.join(' | ').slice(0, 600);
    const needsSpecConfirm = Boolean(specNotes);
    if (paymentMethod === 'Cash on Delivery (COD)' && wantInstall) {
      return Response.json(
        { ok: false, error: 'Orders with Doorstep Fitting / Installation must be Prepaid (COD unavailable).' },
        { status: 400 }
      );
    }
    if (paymentMethod === 'Cash on Delivery (COD)' && !codAllowed) {
      return Response.json(
        { ok: false, error: 'Cash on Delivery is unavailable for one or more Prepaid-Only items in your cart.' },
        { status: 400 }
      );
    }

    const shippingQuote = computeShippingQuote({
      items: verifiedItems,
      subtotalOverride: subtotal,
      pincode,
      deliveryMode,
      paymentMethod,
      wantInstall
    });
    if (deliveryMode === 'Same-Day Bike Delivery' && !shippingQuote.sameDayEligible) {
      return Response.json(
        { ok: false, error: shippingQuote.sameDayReason || 'Same-Day delivery is not available for this address or parcel size.' },
        { status: 400 }
      );
    }

    const baseShippingFee = shippingQuote.activeShippingTotal;
    const installationFee = shippingQuote.installationFee;
    const shippingMetaJson = JSON.stringify({
      parcelTier: shippingQuote.parcelTier,
      parcelLabel: shippingQuote.parcelLabel,
      billedWeightKg: shippingQuote.billedWeightKg,
      allFreeShipping: shippingQuote.allFreeShipping,
      courierFee: shippingQuote.activeCourierFee,
      packagingFee: shippingQuote.packagingFee,
      codSurcharge: shippingQuote.codSurcharge,
      installationFee,
      zoneLabel: shippingQuote.zoneLabel
    });
    let promoCode = '';
    let discountAmount = 0;
    let shippingFee = baseShippingFee;
    if (String(data.promoCode || '').trim()) {
      const promoResult = await lookupAndCalculatePromo(env.DB, data.promoCode, subtotal, baseShippingFee);
      if (promoResult) {
        promoCode = promoResult.code;
        discountAmount = promoResult.discountAmount;
        shippingFee = Math.max(0, baseShippingFee - promoResult.shippingDiscount);
      }
    }
    const total = Math.max(1, subtotal - discountAmount + shippingFee + installationFee);
    const createdAt = new Date().toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    // Step A: Create Razorpay Order + Draft Order Row so interrupted UPI/browser switches recover via webhook
    if (data.action === 'create_razorpay_order') {
      const draftOrderCode = `GR-${Math.floor(100000 + Math.random() * 900000)}`;
      const rzpOrder = await createRazorpayRemoteOrder(env, {
        amountInRupees: total,
        receipt: draftOrderCode,
        notes: {
          order_code: draftOrderCode,
          customer_phone: phone.replace(/\D/g, '').slice(-10),
          delivery_mode: deliveryMode,
          promo_code: promoCode || ''
        }
      });

      await env.DB.prepare(
        `INSERT INTO orders (
          order_code, user_id, customer_name, phone, address, pincode, delivery_mode,
          payment_method, payment_status, razorpay_order_id, razorpay_payment_id, razorpay_signature,
          items_json, subtotal, shipping_fee, promo_code, discount_amount, installation_fee, shipping_meta, total, status, tracking_id, notes, spec_notes, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Awaiting Online Payment', ?, '', '', ?, ?, ?, ?, ?, ?, ?, ?, 'Awaiting Payment', '', ?, ?, ?)`
      )
        .bind(
          draftOrderCode,
          sessionUser.id,
          customerName,
          phone,
          address,
          pincode,
          deliveryMode,
          paymentMethod,
          rzpOrder.id,
          JSON.stringify(verifiedItems),
          subtotal,
          shippingFee,
          promoCode,
          discountAmount,
          installationFee,
          shippingMetaJson,
          total,
          notes,
          specNotes,
          createdAt
        )
        .run();

      return Response.json({
        ok: true,
        orderCode: draftOrderCode,
        keyId: env.RAZORPAY_KEY_ID,
        razorpayOrderId: rzpOrder.id,
        amount: rzpOrder.amount,
        currency: rzpOrder.currency
      });
    }

    // Step B: Place Final Order (COD / Offline UPI / Fallback Paid Order)
    const isPaidOnline = Boolean(rzpPaymentId && rzpOrderId && rzpSignature);
    const paymentStatus = isPaidOnline
      ? 'Paid (Online)'
      : paymentMethod === 'Cash on Delivery (COD)'
        ? 'COD Due'
        : 'Awaiting UPI Verification';
    const initialStatus = needsSpecConfirm ? 'Pending Spec Confirmation' : 'New';

    const orderCode = `GR-${Math.floor(100000 + Math.random() * 900000)}`;
    const insertRes = await env.DB.prepare(
      `INSERT INTO orders (
        order_code, user_id, customer_name, phone, address, pincode, delivery_mode,
        payment_method, payment_status, razorpay_order_id, razorpay_payment_id, razorpay_signature,
        items_json, subtotal, shipping_fee, promo_code, discount_amount, installation_fee, shipping_meta, total, status, tracking_id, notes, spec_notes, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', ?, ?, ?)`
    )
      .bind(
        orderCode,
        sessionUser.id,
        customerName,
        phone,
        address,
        pincode,
        deliveryMode,
        paymentMethod,
        paymentStatus,
        rzpOrderId,
        rzpPaymentId,
        rzpSignature,
        JSON.stringify(verifiedItems),
        subtotal,
        shippingFee,
        promoCode,
        discountAmount,
        installationFee,
        shippingMetaJson,
        total,
        initialStatus,
        notes,
        specNotes,
        createdAt
      )
      .run();

    const orderId = Number(insertRes.meta?.last_row_id || 0);
    const freshOrder = await env.DB.prepare('SELECT * FROM orders WHERE id = ?').bind(orderId).first();
    if (freshOrder) {
      try {
        await applyConfirmedOrderSideEffects(env, freshOrder, { strictStock: !isPaidOnline });
      } catch (stockErr) {
        await env.DB.prepare('DELETE FROM orders WHERE id = ?').bind(orderId).run().catch(() => {});
        return Response.json({ ok: false, error: stockErr.message }, { status: 409 });
      }
    }

    const finalRow = (await env.DB.prepare('SELECT * FROM orders WHERE id = ?').bind(orderId).first()) || freshOrder;
    return Response.json({ ok: true, order: formatOrderResponse(finalRow, verifiedItems) }, { status: 201 });
  } catch (err) {
    const status = err.status === 401 ? 401 : err.status === 500 ? 500 : 400;
    return Response.json({ ok: false, error: err.message || 'Could not place order.' }, { status });
  }
}

export async function onRequestPut({ request, env }) {
  if (!(await isOwnerApiAuthorized(request, env))) {
    return Response.json({ ok: false, error: 'Owner authorization required.' }, { status: 401 });
  }

  await ensureOrdersTable(env.DB);
  const data = await request.json().catch(() => ({}));
  const id = Number(data.id);
  const status = String(data.status || 'New').slice(0, 40);
  const paymentStatus = String(data.payment_status || 'Pending').slice(0, 40);
  const trackingId = String(data.tracking_id || '').trim().slice(0, 100);

  if (!id) {
    return Response.json({ ok: false, error: 'Missing order id.' }, { status: 400 });
  }

  const existing = await env.DB.prepare('SELECT order_code, status, payment_status, tracking_id, items_json FROM orders WHERE id = ?').bind(id).first();
  if (!existing) {
    return Response.json({ ok: false, error: 'Order not found.' }, { status: 404 });
  }

  if (existing.status !== 'Cancelled' && existing.status !== 'Awaiting Payment' && status === 'Cancelled') {
    await restoreOrderStock(env.DB, existing.items_json);
    try {
      await cancelReferralEvent(env.DB, existing.order_code);
    } catch {}
    try {
      await ensureSellerTables(env.DB);
      await env.DB.prepare(
        "UPDATE seller_payouts SET payout_status = 'Cancelled' WHERE order_id = ? AND payout_status != 'Paid'"
      ).bind(id).run();
    } catch {}
  } else if (status === 'Delivered') {
    try {
      await ensureSellerTables(env.DB);
      await env.DB.prepare(
        "UPDATE seller_payouts SET fulfillment_status = 'Delivered', payout_status = CASE WHEN payout_status = 'Pending' THEN 'Ready' ELSE payout_status END WHERE order_id = ?"
      ).bind(id).run();
    } catch {}
  }

  await env.DB.prepare(
    'UPDATE orders SET status = ?, payment_status = ?, tracking_id = ? WHERE id = ?'
  )
    .bind(status, paymentStatus, trackingId, id)
    .run();

  if (
    existing.status !== status ||
    existing.payment_status !== paymentStatus ||
    String(existing.tracking_id || '') !== trackingId
  ) {
    try {
      const updatedOrder = await env.DB.prepare('SELECT * FROM orders WHERE id = ?').bind(id).first();
      if (updatedOrder) await notifyCustomerOrderUpdated(env, updatedOrder);
    } catch {}
  }

  return Response.json({ ok: true });
}

export async function onRequestDelete({ request, env }) {
  if (!(await isOwnerApiAuthorized(request, env))) {
    return Response.json({ ok: false, error: 'Owner authorization required.' }, { status: 401 });
  }

  await ensureOrdersTable(env.DB);
  const url = new URL(request.url);
  const id = Number(url.searchParams.get('id'));
  if (!id) {
    return Response.json({ ok: false, error: 'Missing order id.' }, { status: 400 });
  }

  const existing = await env.DB.prepare('SELECT order_code, status, items_json FROM orders WHERE id = ?').bind(id).first();
  if (existing && existing.status !== 'Cancelled' && existing.status !== 'Awaiting Payment') {
    await restoreOrderStock(env.DB, existing.items_json);
  }
  if (existing) {
    try {
      await cancelReferralEvent(env.DB, existing.order_code);
    } catch {}
  }
  try {
    await ensureSellerTables(env.DB);
    await env.DB.prepare(
      "UPDATE seller_payouts SET payout_status = 'Cancelled' WHERE order_id = ? AND payout_status != 'Paid'"
    ).bind(id).run();
  } catch {}

  await env.DB.prepare('DELETE FROM orders WHERE id = ?').bind(id).run();
  return Response.json({ ok: true });
}
