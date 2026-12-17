// functions/api/orders.js
import { getSessionUser } from '../_lib/auth.js';
import { isOwnerApiAuthorized } from '../_lib/owner-auth.js';
import { ensureProductsTableAndColumns } from '../_lib/product-schema.js';
import { cancelReferralEvent, lookupAndCalculatePromo, recordReferralEvent } from '../_lib/promo.js';
import { ensureSellerTables } from '../_lib/seller-auth.js';

async function ensureOrdersTable(db) {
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
      items_json TEXT NOT NULL,
      subtotal INTEGER NOT NULL,
      shipping_fee INTEGER NOT NULL DEFAULT 0,
      promo_code TEXT DEFAULT '',
      discount_amount INTEGER NOT NULL DEFAULT 0,
      total INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'New',
      tracking_id TEXT DEFAULT '',
      notes TEXT DEFAULT '',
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
}

function isNearbyPincode(pincode) {
  return /^7(412|431|432|00)\d{2}$/.test(String(pincode || '').trim());
}

function computeShippingFee(deliveryMode, paymentMethod) {
  if (deliveryMode === 'Same-Day Bike Delivery') return 99;
  if (paymentMethod === 'Cash on Delivery (COD)') return 119;
  return 69;
}

async function resolveCityState(pincode) {
  try {
    const res = await fetch(`https://api.postalpincode.in/pincode/${encodeURIComponent(pincode)}`);
    const json = await res.json();
    const po = json && json[0] && json[0].PostOffice && json[0].PostOffice[0];
    if (po) {
      return {
        city: po.District || 'Kalyani',
        state: po.State || 'West Bengal'
      };
    }
  } catch {}
  return {
    city: isNearbyPincode(pincode) ? 'Kalyani' : 'Kolkata',
    state: 'West Bengal'
  };
}

async function pushOrderToShiprocket(env, orderRecord) {
  if (!env.SHIPROCKET_EMAIL || !env.SHIPROCKET_PASSWORD) {
    throw new Error('Add SHIPROCKET_EMAIL and SHIPROCKET_PASSWORD in Cloudflare Secrets to auto-push orders.');
  }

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

  const parts = String(orderRecord.customer_name || 'Customer').trim().split(/\s+/);
  const firstName = parts[0] || 'Customer';
  const lastName = parts.slice(1).join(' ') || '.';
  const { city, state } = await resolveCityState(orderRecord.pincode);
  const items = Array.isArray(orderRecord.items)
    ? orderRecord.items
    : JSON.parse(orderRecord.items_json || '[]');

  const now = new Date();
  const orderDate = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}-${String(now.getUTCDate()).padStart(2, '0')} ${String(now.getUTCHours()).padStart(2, '0')}:${String(now.getUTCMinutes()).padStart(2, '0')}`;

  const createRes = await fetch('https://apiv2.shiprocket.in/v1/external/orders/create/adhoc', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${loginData.token}`,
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
      length: 25,
      breadth: 20,
      height: 10,
      weight: 0.8
    })
  });

  const createData = await createRes.json();
  if (!createRes.ok || !createData.order_id) {
    throw new Error(createData.message || 'Shiprocket rejected order creation.');
  }

  let trackingSummary = `SR-${createData.order_id}`;
  const shipmentId = createData.shipment_id;

  // Step 2 & 3: Auto-assign courier AWB & request pickup when wallet/pickup is ready
  if (shipmentId) {
    try {
      const awbRes = await fetch('https://apiv2.shiprocket.in/v1/external/courier/assign/awb', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${loginData.token}`,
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
              Authorization: `Bearer ${loginData.token}`,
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

async function verifyRazorpaySignature(orderId, paymentId, signature, secret) {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const mac = await crypto.subtle.sign('HMAC', key, encoder.encode(`${orderId}|${paymentId}`));
  const expected = Array.from(new Uint8Array(mac))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return expected === signature;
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
      'SELECT id, name, price, stock, cod_available, seller_id, seller_name, approved FROM products WHERE id = ?'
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
    subtotal += lineTotal;
    verifiedItems.push({
      id: product.id,
      name: product.name,
      price: Number(product.price),
      qty,
      lineTotal,
      seller_id: product.seller_id || null,
      seller_name: product.seller_name || ''
    });
  }

  return { verifiedItems, subtotal, codAllowed };
}

export async function onRequestGet({ request, env }) {
  try {
    await ensureOrdersTable(env.DB);
    const url = new URL(request.url);

    if (await isOwnerApiAuthorized(request, env)) {
      const { results } = await env.DB.prepare(
        'SELECT * FROM orders ORDER BY id DESC LIMIT 200'
      ).all();
      return Response.json({
        ok: true,
        isAdmin: true,
        shiprocketEnabled: Boolean(env.SHIPROCKET_EMAIL && env.SHIPROCKET_PASSWORD),
        orders: results || []
      });
    }

    const orderCode = (url.searchParams.get('order_code') || '').trim().toUpperCase();
    const phone = (url.searchParams.get('phone') || '').replace(/\D/g, '').slice(-10);
    if (!orderCode || phone.length < 10) {
      return Response.json({ ok: false, error: 'Unauthorized or missing tracking details.' }, { status: 401 });
    }

    const order = await env.DB.prepare(
      'SELECT order_code, customer_name, delivery_mode, payment_method, payment_status, total, status, tracking_id, created_at FROM orders WHERE order_code = ? AND phone LIKE ?'
    )
      .bind(orderCode, `%${phone}`)
      .first();

    if (!order) {
      return Response.json({ ok: false, error: 'Order not found. Check Order ID and phone number.' }, { status: 404 });
    }
    return Response.json({ ok: true, order });
  } catch (err) {
    return Response.json({ ok: false, error: err.message || 'Database error' }, { status: 500 });
  }
}

export async function onRequestPost({ request, env }) {
  try {
    await ensureOrdersTable(env.DB);
    const data = await request.json().catch(() => ({}));

    // Admin action: Push an existing order to Shiprocket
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
      return Response.json({ ok: true, tracking_id: trackingId });
    }

    const sessionUser = await getSessionUser(request, env);
    if (!sessionUser) {
      return Response.json(
        { ok: false, requiresAuth: true, error: 'Please sign in with your mobile number to place an order.' },
        { status: 401 }
      );
    }

    const deliveryMode =
      data.deliveryMode === 'Same-Day Bike Delivery'
        ? 'Same-Day Bike Delivery'
        : 'Shiprocket Standard Delivery';
    const paymentMethod = String(data.paymentMethod || 'UPI / Instant QR').slice(0, 60);
    const pincode = String(data.pincode || '').trim().slice(0, 10);

    if (deliveryMode === 'Same-Day Bike Delivery' && !isNearbyPincode(pincode)) {
      return Response.json(
        { ok: false, error: 'Same-Day Bike Delivery is only available for nearby Nadia/Kolkata PINs.' },
        { status: 400 }
      );
    }

    const { verifiedItems, subtotal, codAllowed } = await resolveVerifiedCart(env.DB, data.items);
    if (paymentMethod === 'Cash on Delivery (COD)' && !codAllowed) {
      return Response.json(
        { ok: false, error: 'Cash on Delivery is unavailable for one or more Prepaid-Only items in your cart.' },
        { status: 400 }
      );
    }
    const baseShippingFee = computeShippingFee(deliveryMode, paymentMethod);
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
    const total = Math.max(1, subtotal - discountAmount + shippingFee);

    // Step A: Create Razorpay Order if online payment requested and keys exist
    if (data.action === 'create_razorpay_order') {
      if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) {
        return Response.json({ ok: false, error: 'Online card gateway not configured yet.' }, { status: 400 });
      }
      const auth = btoa(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`);
      const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          amount: total * 100,
          currency: 'INR',
          receipt: `GR-${Date.now().toString().slice(-6)}`
        })
      });
      const rzpOrder = await rzpRes.json();
      if (!rzpRes.ok || !rzpOrder.id) {
        return Response.json({ ok: false, error: 'Could not start Razorpay checkout.' }, { status: 502 });
      }
      return Response.json({
        ok: true,
        keyId: env.RAZORPAY_KEY_ID,
        razorpayOrderId: rzpOrder.id,
        amount: rzpOrder.amount,
        currency: rzpOrder.currency
      });
    }

    // Step B: Place Final Order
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

    let paymentStatus = paymentMethod === 'Cash on Delivery (COD)' ? 'COD Due' : 'Awaiting UPI Verification';
    const rzpOrderId = String(data.razorpay_order_id || '').trim();
    const rzpPaymentId = String(data.razorpay_payment_id || '').trim();
    const rzpSignature = String(data.razorpay_signature || '').trim();

    if (rzpPaymentId && rzpOrderId && rzpSignature) {
      if (!env.RAZORPAY_KEY_SECRET) {
        return Response.json({ ok: false, error: 'Razorpay verification secret missing.' }, { status: 500 });
      }
      const valid = await verifyRazorpaySignature(rzpOrderId, rzpPaymentId, rzpSignature, env.RAZORPAY_KEY_SECRET);
      if (!valid) {
        return Response.json({ ok: false, error: 'Payment signature verification failed.' }, { status: 400 });
      }
      paymentStatus = 'Paid (Online)';
    }

    // Decrement stock safely
    for (const item of verifiedItems) {
      const stockRes = await env.DB.prepare(
        'UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?'
      )
        .bind(item.qty, item.id, item.qty)
        .run();
      if (!stockRes.meta || stockRes.meta.changes === 0) {
        return Response.json({ ok: false, error: `"${item.name}" just went out of stock.` }, { status: 409 });
      }
    }

    const orderCode = `GR-${Math.floor(100000 + Math.random() * 900000)}`;
    const createdAt = new Date().toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    let initialStatus = 'New';
    let trackingId = '';
    if (
      deliveryMode === 'Shiprocket Standard Delivery' &&
      env.SHIPROCKET_EMAIL &&
      env.SHIPROCKET_PASSWORD &&
      (paymentStatus === 'Paid (Online)' || paymentStatus === 'COD Due')
    ) {
      try {
        trackingId = await pushOrderToShiprocket(env, {
          order_code: orderCode,
          customer_name: customerName,
          address,
          pincode,
          phone,
          items: verifiedItems,
          payment_method: paymentMethod,
          subtotal
        });
        initialStatus = 'Confirmed';
      } catch {}
    }

    const orderInsertRes = await env.DB.prepare(
      `INSERT INTO orders (
        order_code, user_id, customer_name, phone, address, pincode, delivery_mode,
        payment_method, payment_status, razorpay_order_id, razorpay_payment_id,
        items_json, subtotal, shipping_fee, promo_code, discount_amount, total, status, tracking_id, notes, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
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
        JSON.stringify(verifiedItems),
        subtotal,
        shippingFee,
        promoCode,
        discountAmount,
        total,
        initialStatus,
        trackingId,
        notes,
        createdAt
      )
      .run();

    const orderId = Number(orderInsertRes.meta?.last_row_id || 0);
    if (promoCode) {
      try {
        await recordReferralEvent(env.DB, {
          promoCode,
          eventType: 'order',
          refCodeId: orderCode,
          customerName,
          areaOrPin: pincode,
          grossAmount: subtotal
        });
      } catch {}
    }
    const sellerItems = verifiedItems.filter((i) => i.seller_id);
    if (sellerItems.length > 0) {
      try {
        await ensureSellerTables(env.DB);
        for (const item of sellerItems) {
          const sellerRow = await env.DB.prepare('SELECT id, shop_name, commission_pct FROM sellers WHERE id = ?')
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
              orderId,
              orderCode,
              item.seller_id,
              sellerRow?.shop_name || item.seller_name || 'Partner Shop',
              item.name,
              item.qty,
              item.lineTotal,
              commPct,
              commAmt,
              netPayout,
              createdAt
            )
            .run();
        }
      } catch {}
    }

    if (sessionUser) {
      try {
        await env.DB.prepare(
          `UPDATE users
           SET default_address = CASE WHEN COALESCE(default_address, '') = '' THEN ? ELSE default_address END,
               default_pincode = CASE WHEN COALESCE(default_pincode, '') = '' THEN ? ELSE default_pincode END
           WHERE id = ?`
        )
          .bind(address, pincode, sessionUser.id)
          .run();
        await env.DB.prepare('UPDATE user_carts SET items_json = ?, updated_at = ? WHERE user_id = ?')
          .bind('[]', new Date().toISOString(), sessionUser.id)
          .run();
      } catch {}
    }

    return Response.json(
      {
        ok: true,
        order: {
          order_code: orderCode,
          customer_name: customerName,
          phone,
          delivery_mode: deliveryMode,
          payment_method: paymentMethod,
          payment_status: paymentStatus,
          tracking_id: trackingId,
          items: verifiedItems,
          subtotal,
          shipping_fee: shippingFee,
          promo_code: promoCode,
          discount_amount: discountAmount,
          total,
          created_at: createdAt
        }
      },
      { status: 201 }
    );
  } catch (err) {
    return Response.json({ ok: false, error: err.message || 'Could not place order.' }, { status: 400 });
  }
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

  const existing = await env.DB.prepare('SELECT order_code, status, items_json FROM orders WHERE id = ?').bind(id).first();
  if (!existing) {
    return Response.json({ ok: false, error: 'Order not found.' }, { status: 404 });
  }

  if (existing.status !== 'Cancelled' && status === 'Cancelled') {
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
  if (existing && existing.status !== 'Cancelled') {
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
