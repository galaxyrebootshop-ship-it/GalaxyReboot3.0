// functions/_lib/technician-auth.js
// Certified Technician partner authentication, D1 tables, dual-OTP booking dispatch,
// supply shop tables, and privacy-safe public profile helpers.
import {
  buildCookieHeader,
  hashPassword,
  normalizePhone,
  parseCookies,
  verifyPassword
} from './auth.js';
import {
  STARTER_SUPPLY_ITEMS,
  detectDistrictFromPincode,
  normalizePincodeList
} from './technician-kits.js';

export { hashPassword, normalizePhone, verifyPassword };

const TECH_COOKIE_NAME = 'gr_tech_session';
const TECH_SESSION_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days

function toHex(buffer) {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function generateFourDigitOtp() {
  const arr = crypto.getRandomValues(new Uint32Array(1));
  return String(1000 + (arr[0] % 9000));
}

let techTablesEnsured = false;

export async function ensureTechnicianTables(db) {
  if (techTablesEnsured) return;

  await db.prepare(`
    CREATE TABLE IF NOT EXISTS technicians (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      phone TEXT NOT NULL UNIQUE,
      email TEXT DEFAULT '',
      district TEXT NOT NULL DEFAULT 'Nadia',
      base_area TEXT NOT NULL DEFAULT '',
      primary_pincode TEXT NOT NULL DEFAULT '',
      service_pincodes TEXT NOT NULL DEFAULT '',
      district_wide INTEGER NOT NULL DEFAULT 0,
      address TEXT DEFAULT '',
      qualification TEXT NOT NULL DEFAULT '',
      experience_years INTEGER NOT NULL DEFAULT 0,
      skills_json TEXT NOT NULL DEFAULT '[]',
      tool_mode TEXT NOT NULL DEFAULT 'own_tools',
      kit_package_name TEXT DEFAULT '',
      kit_total_amount INTEGER NOT NULL DEFAULT 0,
      kit_upfront_pct INTEGER NOT NULL DEFAULT 75,
      kit_upfront_amount INTEGER NOT NULL DEFAULT 0,
      kit_upfront_paid INTEGER NOT NULL DEFAULT 0,
      kit_balance_due INTEGER NOT NULL DEFAULT 0,
      kit_payment_status TEXT NOT NULL DEFAULT 'Not Needed',
      kit_razorpay_order_id TEXT DEFAULT '',
      kit_razorpay_payment_id TEXT DEFAULT '',
      kit_tracking_code TEXT DEFAULT '',
      payout_cycle TEXT NOT NULL DEFAULT 'Weekly',
      upi_id TEXT DEFAULT '',
      profile_photo_doc_id INTEGER DEFAULT NULL,
      certificate_doc_id INTEGER DEFAULT NULL,
      id_proof_doc_id INTEGER DEFAULT NULL,
      password_hash TEXT NOT NULL,
      commission_pct INTEGER NOT NULL DEFAULT 25,
      status TEXT NOT NULL DEFAULT 'Pending',
      available_now INTEGER NOT NULL DEFAULT 1,
      phone_verified INTEGER NOT NULL DEFAULT 0,
      last_login_at TEXT DEFAULT '',
      created_at TEXT NOT NULL
    )
  `).run();

  const techCols = [
    'profile_photo_doc_id INTEGER DEFAULT NULL',
    'certificate_doc_id INTEGER DEFAULT NULL',
    'id_proof_doc_id INTEGER DEFAULT NULL',
    'district_wide INTEGER NOT NULL DEFAULT 0',
    'available_now INTEGER NOT NULL DEFAULT 1',
    "kit_tracking_code TEXT DEFAULT ''"
  ];
  for (const col of techCols) {
    try {
      await db.prepare(`ALTER TABLE technicians ADD COLUMN ${col}`).run();
    } catch {}
  }

  await db.prepare(`
    CREATE TABLE IF NOT EXISTS technician_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      token TEXT NOT NULL UNIQUE,
      technician_id INTEGER NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    )
  `).run();

  await db.prepare(`
    CREATE TABLE IF NOT EXISTS technician_docs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      technician_id INTEGER NOT NULL DEFAULT 0,
      doc_type TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      data_base64 TEXT NOT NULL,
      created_at TEXT NOT NULL
    )
  `).run();

  await db.prepare(`
    CREATE TABLE IF NOT EXISTS technician_supply_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Consumables',
      price INTEGER NOT NULL DEFAULT 0,
      stock INTEGER NOT NULL DEFAULT 10,
      unit_label TEXT DEFAULT '',
      image_url TEXT DEFAULT '',
      description TEXT DEFAULT '',
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    )
  `).run();

  const supplyCnt = await db.prepare('SELECT COUNT(*) AS cnt FROM technician_supply_items').first();
  if (!supplyCnt || Number(supplyCnt.cnt) === 0) {
    const nowIso = new Date().toISOString();
    for (const item of STARTER_SUPPLY_ITEMS) {
      await db
        .prepare(
          `INSERT INTO technician_supply_items (name, category, price, stock, unit_label, image_url, description, active, created_at)
           VALUES (?, ?, ?, ?, ?, '', ?, 1, ?)`
        )
        .bind(item.name, item.category, item.price, item.stock, item.unit_label, item.description, nowIso)
        .run();
    }
  }

  await db.prepare(`
    CREATE TABLE IF NOT EXISTS technician_supply_orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_code TEXT NOT NULL UNIQUE,
      technician_id INTEGER NOT NULL,
      technician_name TEXT NOT NULL,
      items_json TEXT NOT NULL DEFAULT '[]',
      total_amount INTEGER NOT NULL DEFAULT 0,
      payment_mode TEXT NOT NULL DEFAULT 'Deduct from Payouts',
      payment_status TEXT NOT NULL DEFAULT 'Pending',
      razorpay_order_id TEXT DEFAULT '',
      razorpay_payment_id TEXT DEFAULT '',
      fulfillment_status TEXT NOT NULL DEFAULT 'New',
      tracking_code TEXT DEFAULT '',
      shipping_address TEXT DEFAULT '',
      created_at TEXT NOT NULL
    )
  `).run();

  await db.prepare(`
    CREATE TABLE IF NOT EXISTS service_waitlist (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_name TEXT DEFAULT '',
      phone TEXT NOT NULL,
      pincode TEXT NOT NULL,
      district TEXT DEFAULT '',
      service_needed TEXT DEFAULT '',
      created_at TEXT NOT NULL
    )
  `).run();

  await db.prepare(`
    CREATE TABLE IF NOT EXISTS booking_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      booking_id INTEGER NOT NULL,
      booking_code TEXT NOT NULL,
      sender_role TEXT NOT NULL,
      sender_name TEXT NOT NULL,
      message TEXT NOT NULL,
      created_at TEXT NOT NULL
    )
  `).run();

  await db.prepare(`
    CREATE TABLE IF NOT EXISTS booking_quotes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      quote_code TEXT NOT NULL UNIQUE,
      booking_id INTEGER NOT NULL,
      booking_code TEXT NOT NULL,
      technician_id INTEGER NOT NULL,
      technician_name TEXT NOT NULL,
      product_id INTEGER DEFAULT NULL,
      part_name TEXT NOT NULL,
      issue_note TEXT DEFAULT '',
      part_price INTEGER NOT NULL DEFAULT 0,
      labor_price INTEGER NOT NULL DEFAULT 0,
      total_amount INTEGER NOT NULL DEFAULT 0,
      advance_paid INTEGER NOT NULL DEFAULT 0,
      payment_mode TEXT DEFAULT 'Pay on Replacement Day',
      payment_status TEXT NOT NULL DEFAULT 'Pending Approval',
      razorpay_order_id TEXT DEFAULT '',
      razorpay_payment_id TEXT DEFAULT '',
      follow_up_date TEXT DEFAULT '',
      follow_up_start_otp TEXT DEFAULT '',
      follow_up_complete_otp TEXT DEFAULT '',
      follow_up_started_at TEXT DEFAULT '',
      follow_up_completed_at TEXT DEFAULT '',
      commission_amount INTEGER NOT NULL DEFAULT 0,
      technician_net_payout INTEGER NOT NULL DEFAULT 0,
      cash_remit_status TEXT DEFAULT 'Not Applicable',
      cash_remit_ref TEXT DEFAULT '',
      payout_status TEXT DEFAULT 'Pending',
      status TEXT NOT NULL DEFAULT 'Pending Approval',
      created_at TEXT NOT NULL
    )
  `).run();

  await ensureBookingsDispatchColumns(db);
  techTablesEnsured = true;
}

export async function ensureBookingsDispatchColumns(db) {
  await db.prepare(`
    CREATE TABLE IF NOT EXISTS bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      booking_code TEXT NOT NULL UNIQUE,
      user_id INTEGER DEFAULT NULL,
      customer_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      area TEXT NOT NULL,
      device_type TEXT NOT NULL,
      service_needed TEXT NOT NULL,
      visit_mode TEXT NOT NULL,
      preferred_date TEXT DEFAULT '',
      preferred_slot TEXT DEFAULT '',
      promo_code TEXT DEFAULT '',
      courier_details TEXT DEFAULT '',
      notes TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'New',
      created_at TEXT NOT NULL
    )
  `).run();

  const cols = [
    'user_id INTEGER DEFAULT NULL',
    "promo_code TEXT DEFAULT ''",
    "customer_pincode TEXT DEFAULT ''",
    "district TEXT DEFAULT ''",
    "payment_mode TEXT DEFAULT 'Online via Website'",
    "payment_status TEXT DEFAULT 'Pending'",
    'service_amount INTEGER NOT NULL DEFAULT 0',
    'parts_amount INTEGER NOT NULL DEFAULT 0',
    'labor_amount INTEGER NOT NULL DEFAULT 0',
    'inspection_fee INTEGER NOT NULL DEFAULT 300',
    "razorpay_order_id TEXT DEFAULT ''",
    "razorpay_payment_id TEXT DEFAULT ''",
    'assigned_technician_id INTEGER DEFAULT NULL',
    "assigned_technician_name TEXT DEFAULT ''",
    "dispatch_status TEXT DEFAULT 'Unassigned'",
    "start_otp TEXT DEFAULT ''",
    "complete_otp TEXT DEFAULT ''",
    "start_verified_at TEXT DEFAULT ''",
    'cash_remitted INTEGER NOT NULL DEFAULT 0',
    "cash_remit_ref TEXT DEFAULT ''",
    "cash_remit_status TEXT DEFAULT 'Not Applicable'",
    'commission_pct INTEGER NOT NULL DEFAULT 25',
    'commission_amount INTEGER NOT NULL DEFAULT 0',
    'technician_net_payout INTEGER NOT NULL DEFAULT 0',
    "payout_status TEXT DEFAULT 'Pending'",
    "payout_ref TEXT DEFAULT ''",
    "payout_cycle TEXT DEFAULT 'Weekly'",
    "completed_at TEXT DEFAULT ''",
    "paid_at TEXT DEFAULT ''"
  ];
  for (const colDef of cols) {
    try {
      await db.prepare(`ALTER TABLE bookings ADD COLUMN ${colDef}`).run();
    } catch {}
  }
}

export function sanitizeTechnicianRow(row) {
  if (!row) return null;
  let skills = [];
  try {
    skills = JSON.parse(row.skills_json || '[]');
    if (!Array.isArray(skills)) skills = [];
  } catch {
    skills = [];
  }
  return {
    id: row.id,
    full_name: row.full_name,
    phone: row.phone,
    email: row.email || '',
    district: row.district || '',
    base_area: row.base_area || '',
    primary_pincode: row.primary_pincode || '',
    service_pincodes: row.service_pincodes || '',
    district_wide: Number(row.district_wide || 0),
    address: row.address || '',
    qualification: row.qualification || '',
    experience_years: Number(row.experience_years || 0),
    skills,
    tool_mode: row.tool_mode || 'own_tools',
    kit_package_name: row.kit_package_name || '',
    kit_total_amount: Number(row.kit_total_amount || 0),
    kit_upfront_pct: Number(row.kit_upfront_pct ?? 75),
    kit_upfront_amount: Number(row.kit_upfront_amount || 0),
    kit_upfront_paid: Number(row.kit_upfront_paid || 0),
    kit_balance_due: Number(row.kit_balance_due || 0),
    kit_payment_status: row.kit_payment_status || 'Not Needed',
    kit_tracking_code: row.kit_tracking_code || '',
    payout_cycle: row.payout_cycle || 'Weekly',
    upi_id: row.upi_id || '',
    profile_photo_doc_id: row.profile_photo_doc_id || null,
    profile_photo_url: row.profile_photo_doc_id ? `/api/technician/doc?id=${row.profile_photo_doc_id}` : '/assets/logo.png',
    certificate_doc_id: row.certificate_doc_id || null,
    id_proof_doc_id: row.id_proof_doc_id || null,
    commission_pct: Number(row.commission_pct ?? 25),
    status: row.status || 'Pending',
    available_now: Number(row.available_now ?? 1),
    phone_verified: Number(row.phone_verified || 0),
    last_login_at: row.last_login_at || '',
    created_at: row.created_at
  };
}

// Privacy-safe technician card shown to customers: NEVER exposes technician's direct phone number or home address!
export function toPublicTechnicianCard(techRow) {
  if (!techRow) return null;
  let skills = [];
  try {
    skills = Array.isArray(techRow.skills)
      ? techRow.skills
      : JSON.parse(techRow.skills_json || '[]');
  } catch {
    skills = [];
  }
  return {
    id: techRow.id,
    full_name: techRow.full_name,
    qualification: techRow.qualification || 'Certified Hardware Technician',
    experience_years: Number(techRow.experience_years || 0),
    district: techRow.district || '',
    skills,
    profile_photo_url: techRow.profile_photo_doc_id
      ? `/api/technician/doc?id=${techRow.profile_photo_doc_id}`
      : '/assets/logo.png',
    verified: techRow.status === 'Approved',
    support_phone: '+91 89185 52814',
    privacy_note: 'Direct technician number is hidden for privacy. Call Galaxy Reboot Desk (+91 89185 52814) or message below.'
  };
}

export function buildTechnicianSessionCookie(request, token, maxAge = TECH_SESSION_TTL_SECONDS) {
  return buildCookieHeader(request, TECH_COOKIE_NAME, token, maxAge);
}

export async function createTechnicianSession(db, technicianId) {
  const token = toHex(crypto.getRandomValues(new Uint8Array(32)));
  const now = new Date();
  const expiresAt = new Date(now.getTime() + TECH_SESSION_TTL_SECONDS * 1000).toISOString();
  await db
    .prepare('INSERT INTO technician_sessions (token, technician_id, expires_at, created_at) VALUES (?, ?, ?, ?)')
    .bind(token, technicianId, expiresAt, now.toISOString())
    .run();
  return { token, expiresAt };
}

export async function getSessionTechnician(request, env) {
  if (!env || !env.DB) return null;
  await ensureTechnicianTables(env.DB);
  const cookies = parseCookies(request);
  const token = cookies[TECH_COOKIE_NAME];
  if (!token) return null;

  const row = await env.DB.prepare(`
    SELECT t.*, ts.expires_at
    FROM technician_sessions ts
    JOIN technicians t ON t.id = ts.technician_id
    WHERE ts.token = ?
  `)
    .bind(token)
    .first();

  if (!row) return null;
  if (new Date(row.expires_at).getTime() <= Date.now()) {
    await env.DB.prepare('DELETE FROM technician_sessions WHERE token = ?').bind(token).run();
    return null;
  }

  return sanitizeTechnicianRow(row);
}

export async function deleteTechnicianSessionFromRequest(request, env) {
  if (!env || !env.DB) return;
  await ensureTechnicianTables(env.DB);
  const cookies = parseCookies(request);
  const token = cookies[TECH_COOKIE_NAME];
  if (token) {
    await env.DB.prepare('DELETE FROM technician_sessions WHERE token = ?').bind(token).run();
  }
}

export function technicianMatchesLocation(tech, pincode, district = '') {
  const cleanPin = String(pincode || '').replace(/\D/g, '');
  const inferredDistrict = district || detectDistrictFromPincode(cleanPin);
  if (cleanPin && tech.primary_pincode === cleanPin) return true;
  const list = normalizePincodeList(tech.service_pincodes);
  if (cleanPin && list.includes(cleanPin)) return true;
  if (
    Number(tech.district_wide) === 1 &&
    inferredDistrict &&
    String(tech.district || '').toLowerCase() === String(inferredDistrict).toLowerCase()
  ) {
    return true;
  }
  if (cleanPin && cleanPin.length === 6) {
    const p4 = cleanPin.slice(0, 4);
    if (String(tech.primary_pincode || '').startsWith(p4)) return true;
    if (list.some((p) => p.startsWith(p4))) return true;
  }
  return false;
}

export async function findMatchingTechnicians(db, { pincode = '', district = '' }) {
  await ensureTechnicianTables(db);
  const { results } = await db
    .prepare("SELECT * FROM technicians WHERE status = 'Approved' AND available_now = 1 ORDER BY id DESC")
    .all();
  const cleanPin = String(pincode || '').replace(/\D/g, '');
  const inferredDistrict = district || detectDistrictFromPincode(cleanPin);
  return (results || [])
    .filter((t) => technicianMatchesLocation(t, cleanPin, inferredDistrict))
    .map(sanitizeTechnicianRow);
}
