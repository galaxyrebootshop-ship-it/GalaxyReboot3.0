// functions/api/products.js
import { getVerifiedOwnerEmail, isOwnerApiAuthorized } from '../_lib/owner-auth.js';

const STARTER_PRODUCTS = [
  {
    name: '512GB NVMe M.2 Gen3 SSD (High-Speed)',
    category: 'SSDs & Storage',
    price: 3199,
    mrp: 4299,
    stock: 6,
    condition: 'Brand New',
    warranty: '3 Years Brand Warranty',
    image_url: '',
    description: 'Up to 5x faster boot and app loading vs SATA HDD. Free doorstep fitting available in Kalyani & nearby areas.',
    featured: 1,
    cod_available: 1
  },
  {
    name: '8GB DDR4 3200MHz Laptop SO-DIMM RAM',
    category: 'RAM & Memory',
    price: 1699,
    mrp: 2499,
    stock: 8,
    condition: 'Brand New',
    warranty: '3 Years Brand Warranty',
    image_url: '',
    description: 'Instant multitasking boost for Windows 10/11 laptops. Checked for compatibility before dispatch.',
    featured: 1,
    cod_available: 1
  },
  {
    name: '65W USB-C / Pin Laptop Fast Adapter',
    category: 'Chargers & Batteries',
    price: 1199,
    mrp: 1699,
    stock: 5,
    condition: 'Brand New',
    warranty: '1 Year Replacement Warranty',
    image_url: '',
    description: 'Original-grade surge-protected 65W adapter with power cord for HP, Dell, Lenovo, Asus, and Acer.',
    featured: 0,
    cod_available: 1
  },
  {
    name: 'Dell Latitude / ThinkPad Business Laptop (i5 8th Gen, 16GB/512GB)',
    category: 'Laptops',
    price: 21499,
    mrp: 29999,
    stock: 2,
    condition: 'Tested Refurbished',
    warranty: '6 Months Galaxy Reboot Warranty',
    image_url: '',
    description: '18-point lab tested, freshly serviced with new thermal paste, Windows 11 + MS Office ready to use.',
    featured: 1,
    cod_available: 0
  },
  {
    name: '256GB 2.5" SATA III SSD (For Old Laptops & PCs)',
    category: 'SSDs & Storage',
    price: 1749,
    mrp: 2499,
    stock: 7,
    condition: 'Brand New',
    warranty: '3 Years Brand Warranty',
    image_url: '',
    description: 'Breathe new life into older Intel Core i3/i5/Pentium laptops and desktop PCs with fast SATA SSD speeds.',
    featured: 0,
    cod_available: 1
  },
  {
    name: 'Arctic-Grade Thermal Paste + Anti-Static Brush Kit',
    category: 'Accessories',
    price: 499,
    mrp: 799,
    stock: 10,
    condition: 'Brand New',
    warranty: 'Sealed Pack',
    image_url: '',
    description: 'High-conductivity non-conductive thermal compound for CPU/GPU cooling maintenance at home.',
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

  await db.prepare(`
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      price INTEGER NOT NULL,
      mrp INTEGER NOT NULL DEFAULT 0,
      stock INTEGER NOT NULL DEFAULT 1,
      condition TEXT NOT NULL DEFAULT 'Brand New',
      warranty TEXT NOT NULL DEFAULT '6 Months Warranty',
      image_url TEXT DEFAULT '',
      description TEXT NOT NULL,
      featured INTEGER NOT NULL DEFAULT 0,
      cod_available INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    )
  `).run();

  // Auto-migrate existing D1 tables created before cod_available was added
  const cols = await db.prepare('PRAGMA table_info(products)').all();
  const hasCod = (cols.results || []).some((c) => c.name === 'cod_available');
  if (!hasCod) {
    await db.prepare('ALTER TABLE products ADD COLUMN cod_available INTEGER NOT NULL DEFAULT 1').run();
  }

  const seededRow = await db.prepare("SELECT value FROM settings WHERE key = 'products_seeded'").first();
  if (!seededRow) {
    const existing = await db.prepare('SELECT COUNT(*) AS count FROM products').first();
    if (!existing || Number(existing.count) === 0) {
      const today = new Date().toISOString().slice(0, 10);
      for (const item of STARTER_PRODUCTS) {
        await db.prepare(
          `INSERT INTO products (name, category, price, mrp, stock, condition, warranty, image_url, description, featured, cod_available, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
          .bind(
            item.name,
            item.category,
            item.price,
            item.mrp,
            item.stock,
            item.condition,
            item.warranty,
            item.image_url,
            item.description,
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

function sanitizeImageUrl(raw) {
  const val = String(raw || '').trim().slice(0, 450000);
  if (!val) return '';
  if (
    val.startsWith('data:image/') ||
    val.startsWith('https://') ||
    val.startsWith('http://') ||
    val.startsWith('./') ||
    val.startsWith('/')
  ) {
    return val;
  }
  return '';
}

function parseProductPayload(data) {
  const name = String(data.name || '').trim().slice(0, 120);
  const category = String(data.category || 'Accessories').trim().slice(0, 60);
  const price = Math.max(1, Math.round(Number(data.price) || 0));
  const mrp = Math.max(0, Math.round(Number(data.mrp) || 0));
  const stock = Math.max(0, Math.round(Number(data.stock) ?? 1));
  const condition = String(data.condition || 'Brand New').trim().slice(0, 40);
  const warranty = String(data.warranty || '6 Months Warranty').trim().slice(0, 80);
  const imageUrl = sanitizeImageUrl(data.image_url);
  const description = String(data.description || '').trim().slice(0, 400);
  const featured = data.featured ? 1 : 0;
  const codAvailable =
    data.cod_available === false || data.cod_available === 0 || data.cod_available === '0' ? 0 : 1;

  return {
    name,
    category,
    price,
    mrp,
    stock,
    condition,
    warranty,
    imageUrl,
    description,
    featured,
    codAvailable
  };
}

export async function onRequestGet({ request, env }) {
  try {
    await ensureProductsReady(env.DB);
    const isAdmin = await isOwnerApiAuthorized(request, env);
    const ownerEmail = isAdmin ? await getVerifiedOwnerEmail(request, env) : null;
    const { results } = await env.DB.prepare(
      'SELECT id, name, category, price, mrp, stock, condition, warranty, image_url, description, featured, cod_available, created_at FROM products ORDER BY featured DESC, id DESC'
    ).all();

    return Response.json({
      ok: true,
      isAdmin,
      ownerEmail,
      razorpayEnabled: Boolean(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET),
      products: results || []
    });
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
    `INSERT INTO products (name, category, price, mrp, stock, condition, warranty, image_url, description, featured, cod_available, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      p.name,
      p.category,
      p.price,
      p.mrp,
      p.stock,
      p.condition,
      p.warranty,
      p.imageUrl,
      p.description,
      p.featured,
      p.codAvailable,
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

  const p = parseProductPayload(data);

  if (!id || !p.name || !p.price || !p.description) {
    return Response.json({ ok: false, error: 'Valid id, name, price, and description are required.' }, { status: 400 });
  }

  await env.DB.prepare(
    `UPDATE products
     SET name = ?, category = ?, price = ?, mrp = ?, stock = ?, condition = ?, warranty = ?, image_url = ?, description = ?, featured = ?, cod_available = ?
     WHERE id = ?`
  )
    .bind(
      p.name,
      p.category,
      p.price,
      p.mrp,
      p.stock,
      p.condition,
      p.warranty,
      p.imageUrl,
      p.description,
      p.featured,
      p.codAvailable,
      id
    )
    .run();

  return Response.json({ ok: true });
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

  await env.DB.prepare('DELETE FROM products WHERE id = ?').bind(id).run();
  return Response.json({ ok: true });
}
