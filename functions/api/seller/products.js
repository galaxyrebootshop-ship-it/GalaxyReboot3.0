// functions/api/seller/products.js
import { ensureProductsTableAndColumns, parseProductPayload } from '../../_lib/product-schema.js';
import { getSessionSeller } from '../../_lib/seller-auth.js';

export async function onRequestPost({ request, env }) {
  try {
    await ensureProductsTableAndColumns(env.DB);
    const seller = await getSessionSeller(request, env);
    if (!seller) {
      return Response.json({ ok: false, error: 'Please log in as a shop owner first.' }, { status: 401 });
    }
    if (seller.status === 'Suspended') {
      return Response.json({ ok: false, error: 'Your seller account is suspended.' }, { status: 403 });
    }

    const data = await request.json().catch(() => ({}));
    const p = parseProductPayload(data);
    if (!p.name || !p.price || !p.description) {
      return Response.json({ ok: false, error: 'Product name, selling price, and description are required.' }, { status: 400 });
    }

    const today = new Date().toISOString().slice(0, 10);
    // Seller uploads start as approved = 0 (Pending Owner Review) so rates/quality are verified first.
    const res = await env.DB.prepare(
      `INSERT INTO products (
        name, category, brand, price, mrp, stock, condition, warranty, image_url,
        description, highlights_json, featured, cod_available, weight_kg, seller_id, seller_name, approved, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, 0, ?)`
    )
      .bind(
        p.name,
        p.category,
        p.brand,
        p.price,
        p.mrp,
        p.stock,
        p.condition,
        p.warranty,
        p.imageUrl,
        p.description,
        p.highlightsJson,
        p.codAvailable,
        p.weightKg,
        seller.id,
        seller.shop_name,
        today
      )
      .run();

    return Response.json({ ok: true, id: res.meta?.last_row_id || null, approved: 0 }, { status: 201 });
  } catch (err) {
    return Response.json({ ok: false, error: err.message || 'Could not upload product.' }, { status: 400 });
  }
}

export async function onRequestPut({ request, env }) {
  try {
    await ensureProductsTableAndColumns(env.DB);
    const seller = await getSessionSeller(request, env);
    if (!seller) {
      return Response.json({ ok: false, error: 'Please log in as a shop owner first.' }, { status: 401 });
    }
    if (seller.status === 'Suspended') {
      return Response.json({ ok: false, error: 'Your seller account is suspended.' }, { status: 403 });
    }

    const data = await request.json().catch(() => ({}));
    const id = Number(data.id);
    const p = parseProductPayload(data);
    if (!id || !p.name || !p.price || !p.description) {
      return Response.json({ ok: false, error: 'Valid id, name, price, and description are required.' }, { status: 400 });
    }

    const owned = await env.DB.prepare('SELECT id, price, name, description, category, approved FROM products WHERE id = ? AND seller_id = ?')
      .bind(id, seller.id)
      .first();
    if (!owned) {
      return Response.json({ ok: false, error: 'Product not found for your shop.' }, { status: 404 });
    }

    // Re-require owner review if seller changes price, title, category, or description
    const unchanged =
      Number(owned.price) === p.price &&
      String(owned.name || '') === p.name &&
      String(owned.category || '') === p.category &&
      String(owned.description || '') === p.description;
    const nextApproved = unchanged ? Number(owned.approved) : 0;

    await env.DB.prepare(
      `UPDATE products
       SET name = ?, category = ?, brand = ?, price = ?, mrp = ?, stock = ?, condition = ?, warranty = ?,
           image_url = ?, description = ?, highlights_json = ?, cod_available = ?, weight_kg = ?, seller_name = ?, approved = ?
       WHERE id = ? AND seller_id = ?`
    )
      .bind(
        p.name,
        p.category,
        p.brand,
        p.price,
        p.mrp,
        p.stock,
        p.condition,
        p.warranty,
        p.imageUrl,
        p.description,
        p.highlightsJson,
        p.codAvailable,
        p.weightKg,
        seller.shop_name,
        nextApproved,
        id,
        seller.id
      )
      .run();

    return Response.json({ ok: true, id, approved: nextApproved });
  } catch (err) {
    return Response.json({ ok: false, error: err.message || 'Could not update product.' }, { status: 400 });
  }
}

export async function onRequestDelete({ request, env }) {
  try {
    await ensureProductsTableAndColumns(env.DB);
    const seller = await getSessionSeller(request, env);
    if (!seller) {
      return Response.json({ ok: false, error: 'Please log in as a shop owner first.' }, { status: 401 });
    }
    if (seller.status === 'Suspended') {
      return Response.json({ ok: false, error: 'Your seller account is suspended.' }, { status: 403 });
    }

    const url = new URL(request.url);
    const id = Number(url.searchParams.get('id'));
    if (!id) return Response.json({ ok: false, error: 'Missing product id.' }, { status: 400 });

    const owned = await env.DB.prepare('SELECT id FROM products WHERE id = ? AND seller_id = ?')
      .bind(id, seller.id)
      .first();
    if (!owned) return Response.json({ ok: false, error: 'Product not found for your shop.' }, { status: 404 });

    await env.DB.prepare(
      'DELETE FROM product_media_chunks WHERE media_id IN (SELECT id FROM product_media WHERE product_id = ?)'
    )
      .bind(id)
      .run();
    await env.DB.prepare('DELETE FROM product_media WHERE product_id = ?').bind(id).run();
    await env.DB.prepare('DELETE FROM product_reviews WHERE product_id = ?').bind(id).run();
    await env.DB.prepare('DELETE FROM products WHERE id = ? AND seller_id = ?').bind(id, seller.id).run();
    return Response.json({ ok: true });
  } catch (err) {
    return Response.json({ ok: false, error: err.message || 'Could not delete product.' }, { status: 400 });
  }
}
