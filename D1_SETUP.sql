-- Optional manual SQL setup for Cloudflare D1 (galaxy-reboot-reviews)
-- Note: /api/products and /api/orders also auto-create these tables on first visit.

CREATE TABLE IF NOT EXISTS reviews (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  date TEXT NOT NULL,
  name TEXT NOT NULL,
  area TEXT NOT NULL,
  service TEXT NOT NULL,
  rating INTEGER NOT NULL,
  feedback TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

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
);

CREATE TABLE IF NOT EXISTS product_media (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER NOT NULL,
  media_type TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  total_size INTEGER NOT NULL DEFAULT 0,
  chunk_count INTEGER NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS product_media_chunks (
  media_id INTEGER NOT NULL,
  chunk_index INTEGER NOT NULL,
  data_base64 TEXT NOT NULL,
  PRIMARY KEY (media_id, chunk_index)
);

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
);

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  phone TEXT NOT NULL UNIQUE,
  email TEXT DEFAULT '',
  default_address TEXT DEFAULT '',
  default_pincode TEXT DEFAULT '',
  password_hash TEXT NOT NULL,
  phone_verified INTEGER NOT NULL DEFAULT 0,
  last_login_at TEXT DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS otp_codes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  phone TEXT NOT NULL,
  purpose TEXT NOT NULL,
  code_hash TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  token TEXT NOT NULL UNIQUE,
  user_id INTEGER NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS user_carts (
  user_id INTEGER PRIMARY KEY,
  items_json TEXT NOT NULL DEFAULT '[]',
  updated_at TEXT NOT NULL
);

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
  razorpay_signature TEXT DEFAULT '',
  items_json TEXT NOT NULL,
  subtotal INTEGER NOT NULL,
  shipping_fee INTEGER NOT NULL DEFAULT 0,
  promo_code TEXT DEFAULT '',
  discount_amount INTEGER NOT NULL DEFAULT 0,
  installation_fee INTEGER NOT NULL DEFAULT 0,
  shipping_meta TEXT DEFAULT '',
  total INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'New',
  tracking_id TEXT DEFAULT '',
  notes TEXT DEFAULT '',
  spec_notes TEXT DEFAULT '',
  created_at TEXT NOT NULL
);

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
);

CREATE TABLE IF NOT EXISTS marketing_campaigns (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  platform TEXT NOT NULL,
  campaign_type TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Idea',
  scheduled_date TEXT DEFAULT '',
  target_url TEXT DEFAULT '',
  caption_notes TEXT DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS creator_deals (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  creator_name TEXT NOT NULL,
  handle TEXT NOT NULL,
  platform TEXT NOT NULL,
  followers TEXT DEFAULT '',
  promo_code TEXT DEFAULT '',
  phone TEXT DEFAULT '',
  email TEXT DEFAULT '',
  password_hash TEXT DEFAULT '',
  instagram_url TEXT DEFAULT '',
  facebook_url TEXT DEFAULT '',
  youtube_url TEXT DEFAULT '',
  creator_pin TEXT DEFAULT '',
  creator_upi TEXT DEFAULT '',
  target_referrals INTEGER NOT NULL DEFAULT 10,
  reward_per_referral INTEGER NOT NULL DEFAULT 0,
  commission_pct INTEGER NOT NULL DEFAULT 0,
  discount_offer TEXT DEFAULT '',
  payout_deal TEXT DEFAULT '',
  deal_status TEXT NOT NULL DEFAULT 'Outreach',
  deliverables TEXT DEFAULT '',
  post_link TEXT DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS social_accounts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  platform TEXT NOT NULL,
  account_name TEXT NOT NULL,
  handle TEXT NOT NULL,
  profile_url TEXT DEFAULT '',
  followers_count TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Active',
  notes TEXT DEFAULT '',
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS referral_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  creator_deal_id INTEGER NOT NULL,
  creator_name TEXT NOT NULL,
  promo_code TEXT NOT NULL,
  event_type TEXT NOT NULL,
  ref_code_id TEXT DEFAULT '',
  customer_label TEXT DEFAULT '',
  gross_amount INTEGER NOT NULL DEFAULT 0,
  reward_amount INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'Confirmed',
  payout_ref TEXT DEFAULT '',
  paid_at TEXT DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS creator_sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  token TEXT NOT NULL UNIQUE,
  creator_deal_id INTEGER NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS creator_videos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  creator_deal_id INTEGER NOT NULL,
  creator_name TEXT NOT NULL,
  platform TEXT NOT NULL,
  title TEXT NOT NULL,
  video_url TEXT DEFAULT '',
  has_uploaded_file INTEGER NOT NULL DEFAULT 0,
  mime_type TEXT DEFAULT '',
  total_size INTEGER NOT NULL DEFAULT 0,
  chunk_count INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'Submitted',
  manager_note TEXT DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS creator_video_chunks (
  video_id INTEGER NOT NULL,
  chunk_index INTEGER NOT NULL,
  data_base64 TEXT NOT NULL,
  PRIMARY KEY (video_id, chunk_index)
);

CREATE TABLE IF NOT EXISTS promotions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  promo_code TEXT NOT NULL,
  discount_text TEXT NOT NULL,
  channel TEXT NOT NULL DEFAULT 'All Channels',
  valid_till TEXT DEFAULT '',
  active INTEGER NOT NULL DEFAULT 1,
  notes TEXT DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS customer_login_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  event_type TEXT NOT NULL,
  otp_used INTEGER NOT NULL DEFAULT 0,
  ip_address TEXT DEFAULT '',
  user_agent TEXT DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sellers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  shop_name TEXT NOT NULL,
  owner_name TEXT NOT NULL,
  phone TEXT NOT NULL UNIQUE,
  email TEXT DEFAULT '',
  area TEXT DEFAULT '',
  address TEXT DEFAULT '',
  pincode TEXT DEFAULT '',
  upi_id TEXT DEFAULT '',
  gst_number TEXT DEFAULT '',
  password_hash TEXT NOT NULL,
  commission_pct INTEGER NOT NULL DEFAULT 8,
  status TEXT NOT NULL DEFAULT 'Pending',
  phone_verified INTEGER NOT NULL DEFAULT 0,
  last_login_at TEXT DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS seller_sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  token TEXT NOT NULL UNIQUE,
  seller_id INTEGER NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS seller_payouts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL,
  order_code TEXT NOT NULL,
  seller_id INTEGER NOT NULL,
  seller_name TEXT NOT NULL,
  item_name TEXT NOT NULL,
  qty INTEGER NOT NULL DEFAULT 1,
  gross_amount INTEGER NOT NULL,
  commission_pct INTEGER NOT NULL DEFAULT 8,
  commission_amount INTEGER NOT NULL DEFAULT 0,
  net_payout INTEGER NOT NULL,
  fulfillment_status TEXT NOT NULL DEFAULT 'New',
  payout_status TEXT NOT NULL DEFAULT 'Pending',
  payout_ref TEXT DEFAULT '',
  created_at TEXT NOT NULL,
  paid_at TEXT DEFAULT ''
);

CREATE TABLE IF NOT EXISTS notifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  audience TEXT NOT NULL,
  user_id INTEGER DEFAULT NULL,
  phone TEXT DEFAULT '',
  order_code TEXT DEFAULT '',
  category TEXT NOT NULL DEFAULT 'general',
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  link_url TEXT DEFAULT '/',
  meta_json TEXT DEFAULT '{}',
  is_read INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS push_subscriptions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  audience TEXT NOT NULL,
  user_id INTEGER DEFAULT NULL,
  phone TEXT DEFAULT '',
  endpoint TEXT NOT NULL UNIQUE,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  user_agent TEXT DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS punchlines (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  promo_code TEXT DEFAULT '',
  link_url TEXT DEFAULT '/#shop',
  active INTEGER NOT NULL DEFAULT 1,
  times_sent INTEGER NOT NULL DEFAULT 0,
  last_sent_at TEXT DEFAULT '',
  created_at TEXT NOT NULL
);
