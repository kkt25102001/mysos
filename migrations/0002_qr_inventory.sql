-- Smart Emergency QR - Pre-Printed QR Sticker Inventory System
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS qr_inventory (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  serial_number TEXT NOT NULL UNIQUE,
  qr_uid TEXT NOT NULL UNIQUE,
  qr_url TEXT NOT NULL,
  pin_hash TEXT NOT NULL,
  batch_code TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'available' CHECK (
    status IN ('available', 'reserved', 'sold', 'activated', 'blocked', 'damaged')
  ),
  assigned_order_id INTEGER,
  user_id INTEGER,
  vehicle_id INTEGER,
  replaced_by_qr_uid TEXT,
  notes TEXT,
  activated_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (assigned_order_id) REFERENCES orders(id) ON DELETE SET NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_qr_inv_uid ON qr_inventory(qr_uid);
CREATE INDEX IF NOT EXISTS idx_qr_inv_serial ON qr_inventory(serial_number);
CREATE INDEX IF NOT EXISTS idx_qr_inv_status ON qr_inventory(status);
CREATE INDEX IF NOT EXISTS idx_qr_inv_batch ON qr_inventory(batch_code);
CREATE INDEX IF NOT EXISTS idx_qr_inv_order ON qr_inventory(assigned_order_id);
