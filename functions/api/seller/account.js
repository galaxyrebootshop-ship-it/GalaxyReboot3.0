// functions/api/seller/account.js
import { ensureProductsTableAndColumns } from '../../_lib/product-schema.js';
import { ensureSellerTables, getSessionSeller } from '../../_lib/seller-auth.js';

export async function onRequestGet({ request, env }) {
  try {
    await ensureSellerTables(env.DB);
    await ensureProductsTableAndColumns(env.DB);
    const seller = await getSessionSeller(request, env);
    if (!seller) {
      return Response.json({ ok: true, authenticated: false, seller: null, products: [], payouts: [] });
    }

    const [{ results: products }, { results: payouts }] = await Promise.all([
      env.DB.prepare(
        'SELECT id, name, category, brand, price, mrp, stock, condition, warranty, image_url, description, highlights_json, cod_available, free_shipping, weight_kg, approved, media_count, has_video, created_at FROM products WHERE seller_id = ? ORDER BY id DESC'
      )
        .bind(seller.id)
        .all(),
      env.DB.prepare(
        'SELECT * FROM seller_payouts WHERE seller_id = ? ORDER BY id DESC LIMIT 200'
      )
        .bind(seller.id)
        .all()
    ]);

    return Response.json({
      ok: true,
      authenticated: true,
      seller,
      products: products || [],
      payouts: payouts || []
    });
  } catch (err) {
    return Response.json({ ok: false, error: err.message || 'Could not load seller account.' }, { status: 500 });
  }
}

export async function onRequestPut({ request, env }) {
  try {
    await ensureSellerTables(env.DB);
    const seller = await getSessionSeller(request, env);
    if (!seller) {
      return Response.json({ ok: false, error: 'Please log in as a seller first.' }, { status: 401 });
    }
    if (seller.status === 'Suspended') {
      return Response.json({ ok: false, error: 'Your seller account is suspended.' }, { status: 403 });
    }

    const body = await request.json().catch(() => ({}));
    const email = String(body.email ?? seller.email ?? '').trim().slice(0, 120);
    const area = String(body.area ?? seller.area ?? '').trim().slice(0, 80);
    const address = String(body.address ?? seller.address ?? '').trim().slice(0, 260);
    const pincode = String(body.pincode ?? seller.pincode ?? '').trim().slice(0, 6);
    const upiId = String(body.upi_id ?? seller.upi_id ?? '').trim().slice(0, 80);
    const gstNumber = String(body.gst_number ?? seller.gst_number ?? '').trim().toUpperCase().slice(0, 30);

    if (pincode && !/^\d{6}$/.test(pincode)) {
      return Response.json({ ok: false, error: 'PIN code must be 6 digits.' }, { status: 400 });
    }

    await env.DB.prepare(
      'UPDATE sellers SET email = ?, area = ?, address = ?, pincode = ?, upi_id = ?, gst_number = ? WHERE id = ?'
    )
      .bind(email, area, address, pincode, upiId, gstNumber, seller.id)
      .run();

    return Response.json({
      ok: true,
      seller: {
        ...seller,
        email,
        area,
        address,
        pincode,
        upi_id: upiId,
        gst_number: gstNumber
      }
    });
  } catch (err) {
    return Response.json({ ok: false, error: err.message || 'Could not update shop profile.' }, { status: 500 });
  }
}
