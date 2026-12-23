// functions/_lib/technician-kits.js
// Shared West Bengal PIN-code district coverage, dynamic Toolkit configuration (75% Prepaid / 25% Post-Start),
// and internal Technician Supply Shop starter items.

export const WEST_BENGAL_DISTRICTS = [
  'Nadia',
  'North 24 Parganas',
  'Kolkata',
  'South 24 Parganas',
  'Howrah',
  'Hooghly',
  'Purba Bardhaman',
  'Paschim Bardhaman',
  'Murshidabad',
  'Birbhum',
  'Bankura',
  'Purulia',
  'Paschim Medinipur',
  'Purba Medinipur',
  'Jhargram',
  'Malda',
  'Uttar Dinajpur',
  'Dakshin Dinajpur',
  'Darjeeling',
  'Kalimpong',
  'Jalpaiguri',
  'Alipurduar',
  'Cooch Behar',
  'Other India State'
];

export const DEFAULT_TOOLKIT_CONFIG = {
  package_name: 'Galaxy Reboot Pro Servicing Toolkit',
  price: 0, // Owner can set exact kit price anytime in Owner Studio -> Technicians & Kits
  price_note: 'Final kit price & photo will be confirmed by Galaxy Reboot Owner Studio',
  upfront_pct: 75,
  post_start_pct: 25,
  image_url: '/assets/logo.png',
  contents: [
    'Precision Magnetic Screwdriver & Bit Set',
    'ESD Anti-Static Wrist Strap & Work Mat',
    'High-Conductivity Thermal Paste & Spreader',
    'Anti-Static Dusting Brush, Air Blower & Pry Tools',
    'IPA Cleaner Bottle & Microfiber Cloth'
  ]
};

export const STARTER_SUPPLY_ITEMS = [
  {
    name: 'Arctic-Grade Thermal Paste Syringe (4g)',
    category: 'Consumables',
    price: 299,
    stock: 40,
    unit_label: '1 Syringe (6–8 Laptops)',
    description: 'High thermal conductivity non-conductive paste for laptop & desktop CPUs/GPUs.'
  },
  {
    name: 'IPA 99.9% PCB & Connector Cleaning Spray (200ml)',
    category: 'Consumables',
    price: 180,
    stock: 35,
    unit_label: '1 Bottle',
    description: 'Safe fast-drying isopropyl alcohol for cleaning RAM slots, ports & motherboards.'
  },
  {
    name: 'Precision 64-in-1 Magnetic Screwdriver Kit',
    category: 'Hand Tools',
    price: 699,
    stock: 20,
    unit_label: 'Full Set',
    description: 'Replacement CR-V magnetic bit kit for MacBooks, Windows laptops & desktops.'
  },
  {
    name: 'ESD Anti-Static Brush + Air Blower + Pry Set',
    category: 'Cleaning Tools',
    price: 349,
    stock: 25,
    unit_label: 'Combo Pack',
    description: 'Replacement dust blower, ESD fan brush, and metal/nylon opening spudgers.'
  },
  {
    name: 'CR2032 CMOS Battery Pack (5 pcs) + Thermal Pads',
    category: 'Spares',
    price: 249,
    stock: 50,
    unit_label: '5 Batteries + Pads',
    description: 'Essential field spares for BIOS resets and NVMe SSD / VRM cooling pads.'
  }
];

export async function getToolkitConfig(db) {
  try {
    await db.prepare('CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)').run();
    const row = await db.prepare("SELECT value FROM settings WHERE key = 'tech_kit_config'").first();
    if (row?.value) {
      const parsed = JSON.parse(row.value);
      const upfrontPct = Math.min(90, Math.max(50, Math.round(Number(parsed.upfront_pct ?? 75))));
      const price = Math.max(0, Math.round(Number(parsed.price ?? 0)));
      return {
        package_name: String(parsed.package_name || DEFAULT_TOOLKIT_CONFIG.package_name).trim(),
        price,
        price_note: String(parsed.price_note || DEFAULT_TOOLKIT_CONFIG.price_note).trim(),
        upfront_pct: upfrontPct,
        post_start_pct: 100 - upfrontPct,
        upfront_amount: Math.round((price * upfrontPct) / 100),
        post_start_amount: Math.max(0, price - Math.round((price * upfrontPct) / 100)),
        image_url: String(parsed.image_url || DEFAULT_TOOLKIT_CONFIG.image_url).trim(),
        contents: Array.isArray(parsed.contents) && parsed.contents.length
          ? parsed.contents.map((c) => String(c || '').trim()).filter(Boolean)
          : DEFAULT_TOOLKIT_CONFIG.contents
      };
    }
  } catch {}
  return {
    ...DEFAULT_TOOLKIT_CONFIG,
    upfront_amount: 0,
    post_start_amount: 0
  };
}

export async function saveToolkitConfig(db, input) {
  await db.prepare('CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)').run();
  const current = await getToolkitConfig(db);
  const price = Math.max(0, Math.round(Number(input.price ?? current.price ?? 0)));
  const upfrontPct = Math.min(90, Math.max(50, Math.round(Number(input.upfront_pct ?? current.upfront_pct ?? 75))));
  const contents = Array.isArray(input.contents)
    ? input.contents.map((c) => String(c || '').trim()).filter(Boolean).slice(0, 15)
    : current.contents;

  const next = {
    package_name: String(input.package_name || current.package_name).trim().slice(0, 120),
    price,
    price_note: String(input.price_note ?? current.price_note ?? '').trim().slice(0, 180),
    upfront_pct: upfrontPct,
    post_start_pct: 100 - upfrontPct,
    image_url: String(input.image_url || current.image_url || '/assets/logo.png').trim().slice(0, 260),
    contents: contents.length ? contents : DEFAULT_TOOLKIT_CONFIG.contents
  };

  await db
    .prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('tech_kit_config', ?)")
    .bind(JSON.stringify(next))
    .run();

  return await getToolkitConfig(db);
}

export function detectDistrictFromPincode(pin) {
  const clean = String(pin || '').replace(/\D/g, '');
  if (!/^\d{6}$/.test(clean)) return '';
  const p3 = Number(clean.slice(0, 3));
  if (p3 === 700) return 'Kolkata';
  if (p3 === 711) return 'Howrah';
  if (p3 === 712) return 'Hooghly';
  if (p3 === 713) return 'Purba Bardhaman';
  if (p3 === 721) return 'Paschim Medinipur';
  if (p3 === 722) return 'Bankura';
  if (p3 === 723) return 'Purulia';
  if (p3 === 731) return 'Birbhum';
  if (p3 === 732) return 'Malda';
  if (p3 === 733) return 'Uttar Dinajpur';
  if (p3 === 734) return 'Darjeeling';
  if (p3 === 735) return 'Jalpaiguri';
  if (p3 === 736) return 'Cooch Behar';
  if (p3 === 741) return 'Nadia';
  if (p3 === 742) return 'Murshidabad';
  if (p3 === 743) return Number(clean) >= 743300 ? 'South 24 Parganas' : 'North 24 Parganas';
  return 'Other India State';
}

export function isWestBengalPincode(pin) {
  const clean = String(pin || '').replace(/\D/g, '');
  if (!/^\d{6}$/.test(clean)) return false;
  const p3 = Number(clean.slice(0, 3));
  return p3 >= 700 && p3 <= 743;
}

export function isCoreHubPincode(pin) {
  const clean = String(pin || '').replace(/\D/g, '');
  if (!/^\d{6}$/.test(clean)) return false;
  if (clean.startsWith('700')) return true; // Kolkata
  if (clean.startsWith('7412')) return true; // Haringhata, Kalyani, Chakdaha, Ranaghat
  if (clean.startsWith('7431') || clean.startsWith('7432')) return true; // Naihati, Barrackpore, Habra, Bongaon
  return false;
}

export function normalizePincodeList(raw) {
  const parts = String(raw || '')
    .split(/[\s,;]+/)
    .map((s) => s.replace(/\D/g, ''))
    .filter((s) => /^\d{6}$/.test(s));
  return Array.from(new Set(parts)).slice(0, 40);
}
