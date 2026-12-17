// functions/_lib/product-schema.js
// Shared product table schema, safe migrations, and payload sanitization.

export async function ensureProductsTableAndColumns(db) {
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
      seller_id INTEGER DEFAULT NULL,
      seller_name TEXT DEFAULT '',
      approved INTEGER NOT NULL DEFAULT 1,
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

export function parseProductPayload(data) {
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
