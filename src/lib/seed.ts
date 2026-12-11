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

      // One-time idempotent migration for AlertRide brand + single ₹349 plan + UPI QR settings
      const v4Flag = await queryOne<{ setting_value: string }>(
        db,
        "SELECT setting_value FROM website_settings WHERE setting_key = 'seed_alertride_v4'"
      );

      if (!v4Flag) {
        await execute(
          db,
          `UPDATE plans
           SET name = 'AlertRide SMART QR',
               description = 'Complete AlertRide emergency QR protection for your vehicle with instant PNG & PDF download.',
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
          ["site_name", "AlertRide"],
          [
            "hero_subheadline",
            "Give first responders, passersby, and traffic authorities instant access to your family emergency contacts with one privacy-first AlertRide vehicle QR card.",
          ],
          ["upi_id", "kktanna2510@okhdfcbank"],
          ["upi_payee_name", "Khushi Tanna"],
          ["support_phone", "9408924916"],
          ["support_email", "support@alertride.in"],
          ["office_city", "Dwarka"],
          ["seed_mysos_v3", "1"],
          ["seed_alertride_v4", "1"],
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

      // One-time idempotent migration for updated 1-vehicle / 2-contact / private-scan FAQs
      const v5Flag = await queryOne<{ setting_value: string }>(
        db,
        "SELECT setting_value FROM website_settings WHERE setting_key = 'seed_alertride_v5'"
      );

      if (!v5Flag) {
        await execute(
          db,
          `UPDATE faqs
           SET answer = 'Never. Passwords, emails, phone numbers, and family contact names are never exposed on public QR scans—scanners only see Primary Number and Secondary Number call/WhatsApp buttons, plus whichever vehicle details you allow.'
           WHERE id = 3`
        );
        await execute(
          db,
          `UPDATE faqs
           SET answer = 'Register your vehicle with up to 2 emergency contacts and pay ₹349 via UPI or Cash. Once our admin verifies your payment, your unique AlertRide QR code is activated and ready for instant PNG/PDF download.'
           WHERE id = 4`
        );
        await execute(
          db,
          `UPDATE faqs
           SET question = 'How many vehicles and emergency contacts does the plan include?',
               answer = 'The AlertRide SMART QR plan (₹349) covers 1 vehicle with up to 2 prioritized emergency contacts (Primary & Secondary), editable anytime from your Customer Dashboard.'
           WHERE id = 5`
        );
        await execute(
          db,
          `INSERT INTO website_settings (setting_key, setting_value, updated_at)
           VALUES ('seed_alertride_v5', '1', datetime('now'))
           ON CONFLICT(setting_key) DO UPDATE SET setting_value = excluded.setting_value, updated_at = datetime('now')`
        );
      }

      // One-time idempotent migration for FAQ #3 reflecting name + Primary/Secondary hidden-number display
      const v6Flag = await queryOne<{ setting_value: string }>(
        db,
        "SELECT setting_value FROM website_settings WHERE setting_key = 'seed_alertride_v6'"
      );

      if (!v6Flag) {
        await execute(
          db,
          `UPDATE faqs
           SET answer = 'Never. Passwords, emails, and raw phone numbers are never exposed on public QR scans—scanners only see each contact name with Primary Number / Secondary Number call & WhatsApp buttons, plus whichever vehicle details you allow.'
           WHERE id = 3`
        );
        await execute(
          db,
          `INSERT INTO website_settings (setting_key, setting_value, updated_at)
           VALUES ('seed_alertride_v6', '1', datetime('now'))
           ON CONFLICT(setting_key) DO UPDATE SET setting_value = excluded.setting_value, updated_at = datetime('now')`
        );
      }
    })();
  }

  return globalForSeed.__smartEmergencySeedPromise;
}
