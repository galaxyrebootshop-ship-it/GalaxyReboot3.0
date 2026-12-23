// functions/api/products.js
import { getVerifiedOwnerEmail, isOwnerApiAuthorized } from '../_lib/owner-auth.js';
import { ensureProductsTableAndColumns, parseProductPayload } from '../_lib/product-schema.js';
import { getProductReviewSummary } from './product-reviews.js';

const STARTER_PRODUCTS = [
  {
    name: '512GB NVMe M.2 Gen3 SSD (High-Speed)',
    category: 'SSDs & Storage',
    brand: 'Galaxy Certified / WD / Crucial',
    price: 3199,
    mrp: 4299,
    stock: 6,
    condition: 'Brand New',
    warranty: '3 Years Brand Warranty',
    image_url: '',
    description: 'Up to 5x faster boot and app loading vs SATA HDD. Free doorstep fitting available in Kalyani & nearby areas.',
    highlights_json: JSON.stringify([
      'PCIe Gen3 x4 NVMe M.2 2280 high-speed solid state drive',
      'Up to 3,500 MB/s sequential read speed for instant Windows boot',
      'Free doorstep fitting option across Haringhata, Kalyani & Kolkata',
      'Sealed retail unit with 3 Years Manufacturer Warranty'
    ]),
    featured: 1,
    cod_available: 1
  },
  {
    name: '8GB DDR4 3200MHz Laptop SO-DIMM RAM',
    category: 'RAM & Memory',
    brand: 'Crucial / Kingston',
    price: 1699,
    mrp: 2499,
    stock: 8,
    condition: 'Brand New',
    warranty: '3 Years Brand Warranty',
    image_url: '',
    description: 'Instant multitasking boost for Windows 10/11 laptops. Checked for compatibility before dispatch.',
    highlights_json: JSON.stringify([
      '8GB DDR4 SO-DIMM 3200MHz (compatible with 2666/2400MHz laptops)',
      'Low-power 1.2V memory module for faster Chrome, Excel & coding',
      'Compatibility verified by Galaxy Reboot technician before dispatch'
    ]),
    featured: 1,
    cod_available: 1
  },
  {
    name: '65W USB-C / Pin Laptop Fast Adapter',
    category: 'Chargers, Batteries & Power Banks',
    brand: 'OEM Original Grade',
    price: 1199,
    mrp: 1699,
    stock: 5,
    condition: 'Brand New',
    warranty: '1 Year Replacement Warranty',
    image_url: '',
    description: 'Original-grade surge-protected 65W adapter with power cord for HP, Dell, Lenovo, Asus, and Acer.',
    highlights_json: JSON.stringify([
      '65W regulated output with over-voltage & short-circuit protection',
      'Includes heavy-duty 3-pin Indian power cord in the box',
      '1 Year direct replacement warranty against manufacturing defects'
    ]),
    featured: 0,
    cod_available: 1
  },
  {
    name: 'Dell Latitude / ThinkPad Business Laptop (i5 8th Gen, 16GB/512GB)',
    category: 'Laptops & Notebooks',
    brand: 'Dell / Lenovo',
    price: 21499,
    mrp: 29999,
    stock: 2,
    condition: 'Tested Refurbished',
    warranty: '6 Months Galaxy Reboot Warranty',
    image_url: '',
    description: '18-point lab tested, freshly serviced with new thermal paste, Windows 11 + MS Office ready to use.',
    highlights_json: JSON.stringify([
      'Intel Core i5 8th Gen Quad-Core + 16GB RAM + 512GB NVMe SSD',
      '18-point Galaxy Reboot Lab tested with fresh thermal paste & fan service',
      'Windows 11 Pro + MS Office ready out of the box',
      'Includes tested charger + 6 Months Galaxy Reboot Hardware Warranty'
    ]),
    featured: 1,
    cod_available: 0
  },
  {
    name: '256GB 2.5" SATA III SSD (For Old Laptops & PCs)',
    category: 'SSDs & Storage',
    brand: 'Crucial / EVM',
    price: 1749,
    mrp: 2499,
    stock: 7,
    condition: 'Brand New',
    warranty: '3 Years Brand Warranty',
    image_url: '',
    description: 'Breathe new life into older Intel Core i3/i5/Pentium laptops and desktop PCs with fast SATA SSD speeds.',
    highlights_json: JSON.stringify([
      'Standard 2.5-inch SATA III (6 Gb/s) — fits 99% of older laptops & desktops',
      'Up to 540 MB/s read speeds — turns sluggish HDD PCs snappy again',
      'Doorstep cloning/Windows installation support available locally'
    ]),
    featured: 0,
    cod_available: 1
  },
  {
    name: 'Arctic-Grade Thermal Paste + Anti-Static Brush Kit',
    category: 'Cables, Adapters & Accessories',
    brand: 'Galaxy Toolkit',
    price: 499,
    mrp: 799,
    stock: 10,
    condition: 'Brand New',
    warranty: 'Sealed Pack',
    image_url: '',
    description: 'High-conductivity non-conductive thermal compound for CPU/GPU cooling maintenance at home.',
    highlights_json: JSON.stringify([
      'Non-capacitive, metal-free high-conductivity thermal compound',
      'Safe for laptop CPU/GPU dies and desktop heatsinks',
      'Includes precision spatula + anti-static cleaning brush'
    ]),
    featured: 0,
    cod_available: 1
  }
];

async function ensureProductsReady(db) {
  await db.prepare(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    )
  `).run();

  await ensureProductsTableAndColumns(db);

  const seededRow = await db.prepare("SELECT value FROM settings WHERE key = 'products_seeded'").first();
  if (!seededRow) {
    const existing = await db.prepare('SELECT COUNT(*) AS count FROM products').first();
    if (!existing || Number(existing.count) === 0) {
      const today = new Date().toISOString().slice(0, 10);
      for (const item of STARTER_PRODUCTS) {
        await db.prepare(
          `INSERT INTO products (name, category, brand, price, mrp, stock, condition, warranty, image_url, description, highlights_json, featured, cod_available, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
          .bind(
            item.name,
            item.category,
            item.brand || '',
            item.price,
            item.mrp,
            item.stock,
            item.condition,
            item.warranty,
            item.image_url,
            item.description,
            item.highlights_json || '[]',
            item.featured,
            item.cod_available,
            today
          )
          .run();
      }
    }
    await db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('products_seeded', '1')").run();
  }
}

export async function onRequestGet({ request, env }) {
  try {
    await ensureProductsReady(env.DB);
    const url = new URL(request.url);
    const singleId = Number(url.searchParams.get('id'));
    const isAdmin = await isOwnerApiAuthorized(request, env);
    const ownerEmail = isAdmin ? await getVerifiedOwnerEmail(request, env) : null;

    if (singleId) {
      const product = await env.DB.prepare(
        `SELECT p.id, p.name, p.category, p.brand, p.price, p.mrp, p.stock, p.condition, p.warranty,
                p.image_url, p.description, p.highlights_json, p.featured, p.cod_available,
                p.free_shipping, p.weight_kg,
                p.seller_id, p.seller_name, p.approved, p.media_count, p.has_video, p.created_at
         FROM products p WHERE p.id = ?`
      )
        .bind(singleId)
        .first();

      if (!product || (!isAdmin && Number(product.approved) !== 1)) {
        return Response.json({ ok: false, error: 'Product not found.' }, { status: 404 });
      }

      const [{ results: mediaRows }, reviewData, sellerRow, { results: relatedRows }] = await Promise.all([
        env.DB.prepare(
          'SELECT id, media_type, mime_type, total_size, sort_order FROM product_media WHERE product_id = ? ORDER BY sort_order ASC, id ASC'
        )
          .bind(singleId)
          .all(),
        getProductReviewSummary(env.DB, singleId),
        product.seller_id
          ? env.DB.prepare('SELECT id, shop_name, area FROM sellers WHERE id = ?').bind(product.seller_id).first()
          : Promise.resolve(null),
        env.DB.prepare(
          `SELECT id, name, category, brand, price, mrp, stock, condition, warranty, image_url, description,
                  cod_available, free_shipping, weight_kg, seller_id, seller_name, media_count, has_video
           FROM products
           WHERE approved = 1 AND id != ?
           ORDER BY (CASE WHEN category = ? THEN 0 ELSE 1 END), featured DESC, id DESC
           LIMIT 8`
        )
          .bind(singleId, product.category)
          .all()
      ]);

      const media = (mediaRows || []).map((m) => ({
        ...m,
        url: `/api/media?id=${m.id}`
      }));

      return Response.json({
        ok: true,
        isAdmin,
        razorpayEnabled: Boolean(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET),
        product,
        media,
        seller: sellerRow,
        reviews: reviewData.reviews,
        ratingSummary: reviewData.ratingSummary,
        relatedProducts: relatedRows || []
      });
    }

    const coverUrlExpr = `CASE
      WHEN p.image_url LIKE 'data:image/%' AND EXISTS(SELECT 1 FROM product_media m WHERE m.product_id = p.id AND m.media_type = 'image')
      THEN '/api/media?id=' || (SELECT m.id FROM product_media m WHERE m.product_id = p.id AND m.media_type = 'image' ORDER BY m.sort_order ASC, m.id ASC LIMIT 1)
      ELSE p.image_url
    END AS image_url`;

    const query = isAdmin
      ? `SELECT p.id, p.name, p.category, p.brand, p.price, p.mrp, p.stock, p.condition, p.warranty,
                ${coverUrlExpr}, p.description, p.highlights_json, p.featured, p.cod_available,
                p.free_shipping, p.weight_kg,
                p.seller_id, p.seller_name, p.approved, p.media_count, p.has_video, p.created_at,
                COALESCE(ROUND(AVG(r.rating), 1), 0) AS avg_rating,
                COUNT(r.id) AS review_count
         FROM products p
         LEFT JOIN product_reviews r ON r.product_id = p.id
         GROUP BY p.id
         ORDER BY p.approved ASC, p.featured DESC, p.id DESC`
      : `SELECT p.id, p.name, p.category, p.brand, p.price, p.mrp, p.stock, p.condition, p.warranty,
                ${coverUrlExpr}, p.description, p.highlights_json, p.featured, p.cod_available,
                p.free_shipping, p.weight_kg,
                p.seller_id, p.seller_name, p.approved, p.media_count, p.has_video, p.created_at,
                COALESCE(ROUND(AVG(r.rating), 1), 0) AS avg_rating,
                COUNT(r.id) AS review_count
         FROM products p
         LEFT JOIN product_reviews r ON r.product_id = p.id
         WHERE p.approved = 1
         GROUP BY p.id
         ORDER BY p.featured DESC, p.id DESC`;
    const { results } = await env.DB.prepare(query).all();

    return Response.json(
      {
        ok: true,
        isAdmin,
        ownerEmail,
        razorpayEnabled: Boolean(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET),
        products: results || []
      },
      isAdmin ? undefined : { headers: { 'Cache-Control': 'public, max-age=30, stale-while-revalidate=60' } }
    );
  } catch (err) {
    return Response.json({ ok: false, error: err.message || 'Database error' }, { status: 500 });
  }
}

export async function onRequestPost({ request, env }) {
  if (!(await isOwnerApiAuthorized(request, env))) {
    return Response.json({ ok: false, error: 'Owner authorization required.' }, { status: 401 });
  }

  await ensureProductsReady(env.DB);
  const data = await request.json().catch(() => ({}));
  const p = parseProductPayload(data);

  if (!p.name || !p.price || !p.description) {
    return Response.json({ ok: false, error: 'Product name, price, and description are required.' }, { status: 400 });
  }

  const today = new Date().toISOString().slice(0, 10);
  const res = await env.DB.prepare(
    `INSERT INTO products (name, category, brand, price, mrp, stock, condition, warranty, image_url, description, highlights_json, featured, cod_available, free_shipping, weight_kg, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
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
      p.featured,
      p.codAvailable,
      p.freeShipping,
      p.weightKg,
      today
    )
    .run();

  return Response.json({ ok: true, id: res.meta?.last_row_id || null }, { status: 201 });
}

export async function onRequestPut({ request, env }) {
  if (!(await isOwnerApiAuthorized(request, env))) {
    return Response.json({ ok: false, error: 'Owner authorization required.' }, { status: 401 });
  }

  await ensureProductsReady(env.DB);
  const data = await request.json().catch(() => ({}));
  const id = Number(data.id);

  // Quick toggle COD without needing full product form payload
  if (id && data.action === 'toggle_cod') {
    const codVal = data.cod_available ? 1 : 0;
    await env.DB.prepare('UPDATE products SET cod_available = ? WHERE id = ?')
      .bind(codVal, id)
      .run();
    return Response.json({ ok: true, cod_available: codVal });
  }

  // Quick toggle Free Delivery without needing full product form payload
  if (id && data.action === 'toggle_free_shipping') {
    const freeVal = data.free_shipping ? 1 : 0;
    await env.DB.prepare('UPDATE products SET free_shipping = ? WHERE id = ?')
      .bind(freeVal, id)
      .run();
    return Response.json({ ok: true, free_shipping: freeVal });
  }

  // Approve or hide seller-uploaded product
  if (id && data.action === 'toggle_approve') {
    const approvedVal = data.approved ? 1 : 0;
    await env.DB.prepare('UPDATE products SET approved = ? WHERE id = ?')
      .bind(approvedVal, id)
      .run();
    return Response.json({ ok: true, approved: approvedVal });
  }

  const p = parseProductPayload(data);

  if (!id || !p.name || !p.price || !p.description) {
    return Response.json({ ok: false, error: 'Valid id, name, price, and description are required.' }, { status: 400 });
  }

  await env.DB.prepare(
    `UPDATE products
     SET name = ?, category = ?, brand = ?, price = ?, mrp = ?, stock = ?, condition = ?, warranty = ?,
         image_url = ?, description = ?, highlights_json = ?, featured = ?, cod_available = ?,
         free_shipping = ?, weight_kg = ?
     WHERE id = ?`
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
      p.featured,
      p.codAvailable,
      p.freeShipping,
      p.weightKg,
      id
    )
    .run();

  return Response.json({ ok: true, id });
}

export async function onRequestDelete({ request, env }) {
  if (!(await isOwnerApiAuthorized(request, env))) {
    return Response.json({ ok: false, error: 'Owner authorization required.' }, { status: 401 });
  }

  await ensureProductsReady(env.DB);
  const url = new URL(request.url);
  const id = Number(url.searchParams.get('id'));
  if (!id) {
    return Response.json({ ok: false, error: 'Missing product id.' }, { status: 400 });
  }

  await env.DB.prepare(
    'DELETE FROM product_media_chunks WHERE media_id IN (SELECT id FROM product_media WHERE product_id = ?)'
  )
    .bind(id)
    .run();
  await env.DB.prepare('DELETE FROM product_media WHERE product_id = ?').bind(id).run();
  await env.DB.prepare('DELETE FROM product_reviews WHERE product_id = ?').bind(id).run();
  await env.DB.prepare('DELETE FROM products WHERE id = ?').bind(id).run();
  return Response.json({ ok: true });
}
