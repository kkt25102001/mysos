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

      // Sync MYSOS brand defaults if placeholder defaults are still present
      await execute(
        db,
        "UPDATE website_settings SET setting_value = 'MYSOS' WHERE setting_key IN ('site_name', 'upi_payee_name') AND setting_value = 'Smart Emergency QR'"
      );
      await execute(
        db,
        "UPDATE website_settings SET setting_value = '9408924916' WHERE setting_key = 'support_phone' AND setting_value = '+91 98000 00000'"
      );
      await execute(
        db,
        "UPDATE website_settings SET setting_value = 'Dwarka' WHERE setting_key = 'office_city' AND setting_value = 'Bengaluru, Karnataka'"
      );
    })();
  }

  return globalForSeed.__smartEmergencySeedPromise;
}
