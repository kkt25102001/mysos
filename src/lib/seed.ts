import bcrypt from "bcryptjs";
import { execute, getDb, queryOne } from "./db";

const globalForSeed = globalThis as unknown as {
  __smartEmergencySeedPromise?: Promise<void>;
};

export async function ensureSeeded(): Promise<void> {
  if (!globalForSeed.__smartEmergencySeedPromise) {
    globalForSeed.__smartEmergencySeedPromise = (async () => {
      const db = await getDb();

      const adminUsername = process.env.ADMIN_DEFAULT_USERNAME || "admin";
      const adminEmail = process.env.ADMIN_DEFAULT_EMAIL || "admin@smartemergencyqr.local";
      const adminPassword = process.env.ADMIN_DEFAULT_PASSWORD || "Admin@12345ChangeMe";

      const existingAdmin = await queryOne<{ id: number }>(
        db,
        "SELECT id FROM admin_users WHERE username = ? OR email = ? LIMIT 1",
        [adminUsername, adminEmail]
      );

      if (!existingAdmin) {
        const passwordHash = await bcrypt.hash(adminPassword, 10);
        await execute(
          db,
          `INSERT INTO admin_users (username, email, full_name, password_hash, role, is_active)
           VALUES (?, ?, ?, ?, 'super_admin', 1)`,
          [adminUsername, adminEmail, "Platform Administrator", passwordHash]
        );
      }

      // One-time idempotent migration for single ₹349 plan + Khushi Tanna UPI QR settings
      const v3Flag = await queryOne<{ setting_value: string }>(
        db,
        "SELECT setting_value FROM website_settings WHERE setting_key = 'seed_mysos_v3'"
      );

      if (!v3Flag) {
        await execute(
          db,
          `UPDATE plans
           SET name = 'MYSOS SMART QR',
               description = 'Complete MYSOS emergency QR protection for your vehicle with instant PNG & PDF download.',
               price_inr = 349,
               max_vehicles = 1,
               max_contacts_per_vehicle = 2,
               sticker_count = 1,
               features_json = '["1 vehicle","Instant PNG & PDF QR card","2 emergency contacts","Name, city & vehicle info","Dynamic emergency profile"]',
               badge_text = 'All-In-One Plan',
               is_popular = 1,
               is_active = 1,
               updated_at = datetime('now')
           WHERE slug = 'basic'`
        );

        await execute(
          db,
          "UPDATE plans SET is_active = 0, is_popular = 0 WHERE slug IN ('premium', 'family')"
        );

        const settingsUpdates: Array<[string, string]> = [
          ["site_name", "MYSOS"],
          ["upi_id", "kktanna2510@okhdfcbank"],
          ["upi_payee_name", "Khushi Tanna"],
          ["support_phone", "9408924916"],
          ["office_city", "Dwarka"],
          ["seed_mysos_v3", "1"],
        ];

        for (const [k, v] of settingsUpdates) {
          await execute(
            db,
            `INSERT INTO website_settings (setting_key, setting_value, updated_at)
             VALUES (?, ?, datetime('now'))
             ON CONFLICT(setting_key) DO UPDATE SET setting_value = excluded.setting_value, updated_at = datetime('now')`,
            [k, v]
          );
        }
      }
    })();
  }

  return globalForSeed.__smartEmergencySeedPromise;
}
