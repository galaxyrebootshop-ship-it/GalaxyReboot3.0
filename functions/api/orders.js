// functions/api/orders.js

async function ensureOrdersTable(db) {
  await db.prepare(`
    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_code TEXT NOT NULL UNIQUE,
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
      total INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'New',
      tracking_id TEXT DEFAULT '',
      notes TEXT DEFAULT '',
      created_at TEXT NOT NULL
    )
  `).run();
}

function isAuthorized(request, env) {
  const adminKey = request.headers.get('x-admin-key') || '';
  return Boolean(env.ADMIN_SECRET && adminKey === env.ADMIN_SECRET);
}

function computeShippingFee(deliveryMode, paymentMethod) {
  if (deliveryMode === 'Kalyani Shop Pickup') return 0;
  if (deliveryMode === 'Same-Day Bike Delivery') return 99;
  if (paymentMethod === 'Cash on Delivery (COD)') return 119;
  return 69; // Shiprocket Prepaid Standard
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

  const verifiedItems = [];
  let subtotal = 0;

  for (const item of rawItems) {
    const productId = Number(item.id);
    const qty = Math.min(20, Math.max(1, Math.round(Number(item.qty) || 1)));
    const product = await db.prepare(
      'SELECT id, name, price, stock FROM products WHERE id = ?'
    )
      .bind(productId)
      .first();

    if (!product) {
      throw new Error(`Product #${productId} is no longer available.`);
    }
    if (Number(product.stock) < qty) {
      throw new Error(`Only ${product.stock} left in stock for "${product.name}".`);
    }

    const lineTotal = Number(product.price) * qty;
    subtotal += lineTotal;
    verifiedItems.push({
      id: product.id,
      name: product.name,
      price: Number(product.price),
      qty,
      lineTotal
    });
  }

  return { verifiedItems, subtotal };
}

export async function onRequestGet({ request, env }) {
  try {
    await ensureOrdersTable(env.DB);
    const url = new URL(request.url);

    if (isAuthorized(request, env)) {
      const { results } = await env.DB.prepare(
        'SELECT * FROM orders ORDER BY id DESC LIMIT 200'
      ).all();
      return Response.json({ ok: true, isAdmin: true, orders: results || [] });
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
    const deliveryMode = String(data.deliveryMode || 'Shiprocket Standard Delivery').slice(0, 60);
    const paymentMethod = String(data.paymentMethod || 'UPI / Instant QR').slice(0, 60);

    const { verifiedItems, subtotal } = await resolveVerifiedCart(env.DB, data.items);
    const shippingFee = computeShippingFee(deliveryMode, paymentMethod);
    const total = subtotal + shippingFee;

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
    const pincode = String(data.pincode || '').trim().slice(0, 10);
    const notes = String(data.notes || '').trim().slice(0, 300);

    if (!customerName || phone.replace(/\D/g, '').length < 10) {
      return Response.json({ ok: false, error: 'Please enter a valid name and 10-digit mobile number.' }, { status: 400 });
    }
    if (deliveryMode !== 'Kalyani Shop Pickup' && (!address || pincode.length < 6)) {
      return Response.json({ ok: false, error: 'Please enter full delivery address and 6-digit PIN code.' }, { status: 400 });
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

    await env.DB.prepare(
      `INSERT INTO orders (
        order_code, customer_name, phone, address, pincode, delivery_mode,
        payment_method, payment_status, razorpay_order_id, razorpay_payment_id,
        items_json, subtotal, shipping_fee, total, status, tracking_id, notes, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(
        orderCode,
        customerName,
        phone,
        address || 'Kalyani Shop Pickup',
        pincode || '741249',
        deliveryMode,
        paymentMethod,
        paymentStatus,
        rzpOrderId,
        rzpPaymentId,
        JSON.stringify(verifiedItems),
        subtotal,
        shippingFee,
        total,
        'New',
        '',
        notes,
        createdAt
      )
      .run();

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
          items: verifiedItems,
          subtotal,
          shipping_fee: shippingFee,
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

export async function onRequestPut({ request, env }) {
  if (!isAuthorized(request, env)) {
    return Response.json({ ok: false, error: 'Wrong owner password.' }, { status: 401 });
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

  await env.DB.prepare(
    'UPDATE orders SET status = ?, payment_status = ?, tracking_id = ? WHERE id = ?'
  )
    .bind(status, paymentStatus, trackingId, id)
    .run();

  return Response.json({ ok: true });
}

export async function onRequestDelete({ request, env }) {
  if (!isAuthorized(request, env)) {
    return Response.json({ ok: false, error: 'Wrong owner password.' }, { status: 401 });
  }

  await ensureOrdersTable(env.DB);
  const url = new URL(request.url);
  const id = Number(url.searchParams.get('id'));
  if (!id) {
    return Response.json({ ok: false, error: 'Missing order id.' }, { status: 400 });
  }

  await env.DB.prepare('DELETE FROM orders WHERE id = ?').bind(id).run();
  return Response.json({ ok: true });
}
