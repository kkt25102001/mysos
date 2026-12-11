-- Smart Emergency QR - Initial Database Schema (Cloudflare D1 / SQLite)
PRAGMA foreign_keys = ON;

-- 1. Customers / Users
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name TEXT NOT NULL,
  mobile TEXT NOT NULL UNIQUE,
  email TEXT UNIQUE,
  password_hash TEXT NOT NULL,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  is_blocked INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 2. Admin Users
CREATE TABLE IF NOT EXISTS admin_users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'super_admin',
  is_active INTEGER NOT NULL DEFAULT 1,
  last_login_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 3. Plans (Basic, Premium, Family - editable from Admin)
CREATE TABLE IF NOT EXISTS plans (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  price_inr INTEGER NOT NULL,
  max_vehicles INTEGER NOT NULL,
  max_contacts_per_vehicle INTEGER NOT NULL,
  sticker_count INTEGER NOT NULL,
  features_json TEXT NOT NULL,
  badge_text TEXT,
  is_popular INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 4. Vehicles
CREATE TABLE IF NOT EXISTS vehicles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  owner_name TEXT NOT NULL,
  registration_number TEXT NOT NULL,
  model TEXT NOT NULL,
  vehicle_type TEXT NOT NULL,
  blood_group TEXT,
  emergency_instructions TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 5. Emergency Contacts (1..5 per vehicle)
CREATE TABLE IF NOT EXISTS emergency_contacts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  vehicle_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  relationship TEXT NOT NULL,
  mobile TEXT NOT NULL,
  priority INTEGER NOT NULL DEFAULT 1 CHECK (priority BETWEEN 1 AND 5),
  whatsapp_enabled INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 6. QR Codes (1 per vehicle, non-sequential random qr_uid)
CREATE TABLE IF NOT EXISTS qr_codes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  qr_uid TEXT NOT NULL UNIQUE,
  vehicle_id INTEGER NOT NULL UNIQUE,
  user_id INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'inactive')),
  qr_url TEXT NOT NULL,
  activated_at TEXT,
  deactivated_at TEXT,
  regenerated_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 7. Orders
CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_number TEXT NOT NULL UNIQUE,
  user_id INTEGER NOT NULL,
  plan_id INTEGER NOT NULL,
  coupon_code TEXT,
  subtotal_amount INTEGER NOT NULL,
  discount_amount INTEGER NOT NULL DEFAULT 0,
  total_amount INTEGER NOT NULL,
  payment_method TEXT NOT NULL DEFAULT 'upi' CHECK (payment_method IN ('upi', 'cash')),
  order_status TEXT NOT NULL DEFAULT 'pending_payment' CHECK (
    order_status IN ('new', 'pending_payment', 'payment_verified', 'processing', 'dispatched', 'delivered', 'cancelled')
  ),
  shipping_address TEXT,
  shipping_city TEXT NOT NULL,
  shipping_state TEXT NOT NULL,
  admin_notes TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (plan_id) REFERENCES plans(id)
);

-- 8. Payments (Manual UPI / Cash verification)
CREATE TABLE IF NOT EXISTS payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL UNIQUE,
  user_id INTEGER NOT NULL,
  amount INTEGER NOT NULL,
  method TEXT NOT NULL CHECK (method IN ('upi', 'cash')),
  payment_status TEXT NOT NULL DEFAULT 'unpaid' CHECK (payment_status IN ('unpaid', 'pending_verification', 'paid')),
  transaction_ref TEXT,
  upi_id TEXT,
  verified_by_admin_id INTEGER,
  verified_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (verified_by_admin_id) REFERENCES admin_users(id)
);

-- 9. Scan Logs (Internal notification & scan history, no precise location/PII)
CREATE TABLE IF NOT EXISTS scan_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  qr_code_id INTEGER NOT NULL,
  qr_uid TEXT NOT NULL,
  vehicle_id INTEGER NOT NULL,
  scanned_at TEXT NOT NULL DEFAULT (datetime('now')),
  device_type TEXT NOT NULL DEFAULT 'Unknown',
  user_agent_summary TEXT NOT NULL DEFAULT 'Browser',
  ip_hash TEXT,
  FOREIGN KEY (qr_code_id) REFERENCES qr_codes(id) ON DELETE CASCADE,
  FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE
);

-- 10. Customer Settings (Public profile visibility controls)
CREATE TABLE IF NOT EXISTS customer_settings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL UNIQUE,
  show_owner_name INTEGER NOT NULL DEFAULT 1,
  show_vehicle_number INTEGER NOT NULL DEFAULT 1,
  show_phone_numbers INTEGER NOT NULL DEFAULT 1,
  mask_phone_digits INTEGER NOT NULL DEFAULT 0,
  show_whatsapp_buttons INTEGER NOT NULL DEFAULT 1,
  show_blood_group INTEGER NOT NULL DEFAULT 1,
  show_city_state INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 11. Website Settings (CMS & Manual Payment Configuration)
CREATE TABLE IF NOT EXISTS website_settings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  setting_key TEXT NOT NULL UNIQUE,
  setting_value TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 12. FAQs (Editable from Admin)
CREATE TABLE IF NOT EXISTS faqs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_published INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 13. Coupons (Editable from Admin)
CREATE TABLE IF NOT EXISTS coupons (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  discount_type TEXT NOT NULL CHECK (discount_type IN ('percent', 'flat')),
  discount_value INTEGER NOT NULL,
  min_order_amount INTEGER NOT NULL DEFAULT 0,
  max_uses INTEGER NOT NULL DEFAULT 100,
  used_count INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  expires_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 14. QR Reports (Damaged / Incorrect QR submissions from public profile)
CREATE TABLE IF NOT EXISTS qr_reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  qr_uid TEXT NOT NULL,
  report_type TEXT NOT NULL CHECK (report_type IN ('damaged', 'incorrect', 'unresponsive', 'other')),
  notes TEXT NOT NULL,
  reporter_contact TEXT,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 15. Contact Messages (From Public Contact Us form)
CREATE TABLE IF NOT EXISTS contact_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  mobile TEXT,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'reviewed')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 16. Sessions (Customer & Admin HTTP-only session tracking + CSRF)
CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  subject_type TEXT NOT NULL CHECK (subject_type IN ('customer', 'admin')),
  subject_id INTEGER NOT NULL,
  csrf_token TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 17. Rate Limits (Login & public QR scan protection)
CREATE TABLE IF NOT EXISTS rate_limits (
  key TEXT PRIMARY KEY,
  count INTEGER NOT NULL DEFAULT 0,
  reset_at INTEGER NOT NULL
);

-- Indexes for fast lookups
CREATE INDEX IF NOT EXISTS idx_users_mobile ON users(mobile);
CREATE INDEX IF NOT EXISTS idx_users_city ON users(city);
CREATE INDEX IF NOT EXISTS idx_vehicles_user ON vehicles(user_id);
CREATE INDEX IF NOT EXISTS idx_contacts_vehicle ON emergency_contacts(vehicle_id, priority);
CREATE INDEX IF NOT EXISTS idx_qr_uid ON qr_codes(qr_uid);
CREATE INDEX IF NOT EXISTS idx_qr_user ON qr_codes(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(order_status);
CREATE INDEX IF NOT EXISTS idx_scan_logs_qr ON scan_logs(qr_code_id, scanned_at);
CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at);

-- Initial Plans Seed (Idempotent - Single ₹349 Plan with 2 Emergency Contacts)
INSERT OR IGNORE INTO plans (slug, name, description, price_inr, max_vehicles, max_contacts_per_vehicle, sticker_count, features_json, badge_text, is_popular, is_active)
VALUES
  (
    'basic',
    'AlertRide SMART QR',
    'Complete AlertRide emergency QR protection for your vehicle with instant PNG & PDF download.',
    349,
    1,
    2,
    1,
    '["1 vehicle","Instant PNG & PDF QR card","2 emergency contacts","Name, city & vehicle info","Dynamic emergency profile"]',
    'All-In-One Plan',
    1,
    1
  ),
  (
    'premium',
    'PREMIUM',
    'Complete safety profile with 5 contacts and scan alerts.',
    499,
    1,
    5,
    1,
    '["1 vehicle","1 premium QR sticker","5 emergency contacts","Vehicle information","Scan notifications"]',
    'Most Popular',
    0,
    0
  ),
  (
    'family',
    'FAMILY',
    'Multi-vehicle coverage for households with up to 3 cars.',
    999,
    3,
    5,
    3,
    '["3 vehicles","3 unique QR stickers","5 emergency contacts per vehicle","Family dashboard","Scan notifications"]',
    'Best Value',
    0,
    0
  );

-- Initial Website Settings Seed (Idempotent)
INSERT OR IGNORE INTO website_settings (setting_key, setting_value)
VALUES
  ('site_name', 'AlertRide'),
  ('hero_headline', 'Your Car. Your Safety. One Smart QR.'),
  ('hero_subheadline', 'Give first responders, passersby, and traffic authorities instant access to your family emergency contacts with one privacy-first AlertRide vehicle QR card.'),
  ('upi_id', 'kktanna2510@okhdfcbank'),
  ('upi_payee_name', 'Khushi Tanna'),
  ('support_phone', '9408924916'),
  ('support_email', 'support@alertride.in'),
  ('office_city', 'Dwarka'),
  ('emergency_disclaimer', 'EMERGENCY DISCLAIMER: This profile is provided voluntarily by the vehicle owner for emergency contact assistance only. In case of an accident, fire, or medical emergency, always dial 112 (National Emergency), 100 (Police), or 108 (Ambulance) first.');

-- Initial FAQs Seed (Idempotent)
INSERT OR IGNORE INTO faqs (id, question, answer, sort_order, is_published)
VALUES
  (1, 'Do people need an app or login to scan my car QR sticker?', 'No. Any smartphone camera or standard QR scanner opens your public emergency profile directly in the mobile browser with zero login required.', 1, 1),
  (2, 'What happens if I change my family emergency phone numbers later?', 'Your QR sticker URL stays permanently the same. Update your contacts anytime from your Customer Dashboard and the scanned page updates immediately.', 2, 1),
  (3, 'Is my personal email, password, or private data exposed on scan?', 'Never. Passwords, emails, and raw phone numbers are never exposed on public QR scans—scanners only see each contact name with Primary Number / Secondary Number call & WhatsApp buttons, plus whichever vehicle details you allow.', 3, 1),
  (4, 'How does payment and QR activation work?', 'Register your vehicle with up to 2 emergency contacts and pay ₹349 via UPI or Cash. Once our admin verifies your payment, your unique AlertRide QR code is activated and ready for instant PNG/PDF download.', 4, 1),
  (5, 'How many vehicles and emergency contacts does the plan include?', 'The AlertRide SMART QR plan (₹349) covers 1 vehicle with up to 2 prioritized emergency contacts (Primary & Secondary), editable anytime from your Customer Dashboard.', 5, 1);

-- Initial Coupon Seed (Idempotent)
INSERT OR IGNORE INTO coupons (code, discount_type, discount_value, min_order_amount, max_uses, used_count, is_active)
VALUES ('SAFE50', 'flat', 50, 299, 500, 0, 1);
