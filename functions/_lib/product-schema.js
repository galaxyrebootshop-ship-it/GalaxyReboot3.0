// functions/_lib/product-schema.js
// Shared product table schema, safe migrations, media tables, and payload sanitization.

export const MEDIA_CHUNK_RAW_BYTES = 262144; // 256 KB raw per D1 chunk row (~350 KB base64)
export const MAX_VIDEO_BYTES = 12 * 1024 * 1024; // 12 MB direct video limit

let productSchemaEnsured = false;

export async function ensureProductsTableAndColumns(db) {
  if (productSchemaEnsured) return;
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
      free_shipping INTEGER NOT NULL DEFAULT 0,
      weight_kg REAL NOT NULL DEFAULT 0,
      seller_id INTEGER DEFAULT NULL,
      seller_name TEXT DEFAULT '',
      approved INTEGER NOT NULL DEFAULT 1,
      brand TEXT DEFAULT '',
      highlights_json TEXT DEFAULT '[]',
      media_count INTEGER NOT NULL DEFAULT 0,
      has_video INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    )
  `).run();

  const cols = await db.prepare('PRAGMA table_info(products)').all();
  const names = new Set((cols.results || []).map((c) => c.name));
  if (!names.has('cod_available')) {
    await db.prepare('ALTER TABLE products ADD COLUMN cod_available INTEGER NOT NULL DEFAULT 1').run();
  }
  if (!names.has('seller_id')) {
    await db.prepare('ALTER TABLE products ADD COLUMN seller_id INTEGER DEFAULT NULL').run();
  }
  if (!names.has('seller_name')) {
    await db.prepare("ALTER TABLE products ADD COLUMN seller_name TEXT DEFAULT ''").run();
  }
  if (!names.has('approved')) {
    await db.prepare('ALTER TABLE products ADD COLUMN approved INTEGER NOT NULL DEFAULT 1').run();
  }
  if (!names.has('brand')) {
    await db.prepare("ALTER TABLE products ADD COLUMN brand TEXT DEFAULT ''").run();
  }
  if (!names.has('highlights_json')) {
    await db.prepare("ALTER TABLE products ADD COLUMN highlights_json TEXT DEFAULT '[]'").run();
  }
  if (!names.has('media_count')) {
    await db.prepare('ALTER TABLE products ADD COLUMN media_count INTEGER NOT NULL DEFAULT 0').run();
  }
  if (!names.has('has_video')) {
    await db.prepare('ALTER TABLE products ADD COLUMN has_video INTEGER NOT NULL DEFAULT 0').run();
  }
  if (!names.has('free_shipping')) {
    await db.prepare('ALTER TABLE products ADD COLUMN free_shipping INTEGER NOT NULL DEFAULT 0').run();
  }
  if (!names.has('weight_kg')) {
    await db.prepare('ALTER TABLE products ADD COLUMN weight_kg REAL NOT NULL DEFAULT 0').run();
  }

  await db.prepare(`
    CREATE TABLE IF NOT EXISTS product_media (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL,
      media_type TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      total_size INTEGER NOT NULL DEFAULT 0,
      chunk_count INTEGER NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    )
  `).run();
  await db.prepare('CREATE INDEX IF NOT EXISTS idx_product_media_pid ON product_media(product_id, sort_order, id)').run();

  await db.prepare(`
    CREATE TABLE IF NOT EXISTS product_media_chunks (
      media_id INTEGER NOT NULL,
      chunk_index INTEGER NOT NULL,
      data_base64 TEXT NOT NULL,
      PRIMARY KEY (media_id, chunk_index)
    )
  `).run();

  await db.prepare(`
    CREATE TABLE IF NOT EXISTS product_reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL,
      user_id INTEGER DEFAULT NULL,
      customer_name TEXT NOT NULL,
      rating INTEGER NOT NULL,
      title TEXT DEFAULT '',
      review_text TEXT NOT NULL,
      verified_purchase INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    )
  `).run();
  await db.prepare('CREATE INDEX IF NOT EXISTS idx_product_reviews_pid ON product_reviews(product_id, id)').run();
  productSchemaEnsured = true;
}

export async function syncProductMediaStats(db, productId) {
  const { results } = await db
    .prepare('SELECT id, media_type FROM product_media WHERE product_id = ? ORDER BY sort_order ASC, id ASC')
    .bind(productId)
    .all();
  const list = results || [];
  const count = list.length;
  const hasVideo = list.some((m) => m.media_type === 'video') ? 1 : 0;
  const firstImg = list.find((m) => m.media_type === 'image');
  if (firstImg) {
    // Store lightweight /api/media?id=... URL instead of inline base64 data URI
    await db
      .prepare('UPDATE products SET media_count = ?, has_video = ?, image_url = ? WHERE id = ?')
      .bind(count, hasVideo, `/api/media?id=${firstImg.id}`, productId)
      .run();
  } else {
    await db
      .prepare('UPDATE products SET media_count = ?, has_video = ? WHERE id = ?')
      .bind(count, hasVideo, productId)
      .run();
  }
  return { media_count: count, has_video: hasVideo, cover_url: firstImg ? `/api/media?id=${firstImg.id}` : '' };
}

export function sanitizeImageUrl(raw) {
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

export function sanitizeHighlights(raw) {
  let arr = [];
  if (Array.isArray(raw)) {
    arr = raw;
  } else if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) arr = parsed;
      } catch {
        arr = trimmed.split(/\r?\n/);
      }
    } else if (trimmed) {
      arr = trimmed.split(/\r?\n/);
    }
  }
  const clean = arr
    .map((line) => String(line || '').trim().replace(/^[-•*]\s*/, '').slice(0, 160))
    .filter(Boolean)
    .slice(0, 10);
  return JSON.stringify(clean);
}

export function parseProductPayload(data) {
  const name = String(data.name || '').trim().slice(0, 140);
  const category = String(data.category || 'Cables, Adapters & Accessories').trim().slice(0, 60);
  const brand = String(data.brand || '').trim().slice(0, 60);
  const price = Math.max(1, Math.round(Number(data.price) || 0));
  const mrp = Math.max(0, Math.round(Number(data.mrp) || 0));
  const stock = Math.max(0, Math.round(Number(data.stock) ?? 1));
  const condition = String(data.condition || 'Brand New').trim().slice(0, 40);
  const warranty = String(data.warranty || '6 Months Warranty').trim().slice(0, 80);
  const imageUrl = sanitizeImageUrl(data.image_url);
  const description = String(data.description || '').trim().slice(0, 1500);
  const highlightsJson = sanitizeHighlights(data.highlights ?? data.highlights_json ?? '');
  const featured = data.featured ? 1 : 0;
  const codAvailable =
    data.cod_available === false || data.cod_available === 0 || data.cod_available === '0' ? 0 : 1;
  const freeShipping =
    data.free_shipping === true || data.free_shipping === 1 || data.free_shipping === '1' ? 1 : 0;
  const rawWeight = Number(data.weight_kg);
  const weightKg =
    Number.isFinite(rawWeight) && rawWeight > 0
      ? Math.min(100, Math.round(rawWeight * 100) / 100)
      : 0;

  return {
    name,
    category,
    brand,
    price,
    mrp,
    stock,
    condition,
    warranty,
    imageUrl,
    description,
    highlightsJson,
    featured,
    codAvailable,
    freeShipping,
    weightKg
  };
}
