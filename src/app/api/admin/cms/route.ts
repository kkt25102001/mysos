import { jsonError, jsonOk } from "@/lib/api-helpers";
import { getAdminSession } from "@/lib/auth";
import { getDb, queryAll } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";

export async function GET() {
  try {
    const session = await getAdminSession();
    if (!session) return jsonError("Unauthorized", 401);

    await ensureSeeded();
    const db = await getDb();
    const plans = await queryAll(
      db,
      "SELECT * FROM plans WHERE is_active = 1 ORDER BY price_inr ASC, id ASC"
    );
    const faqs = await queryAll(db, "SELECT * FROM faqs ORDER BY sort_order ASC, id ASC");
    const coupons = await queryAll(db, "SELECT * FROM coupons ORDER BY id DESC");
    const settingRows = await queryAll<{ setting_key: string; setting_value: string }>(
      db,
      "SELECT setting_key, setting_value FROM website_settings WHERE setting_key NOT LIKE 'seed_%'"
    );

    const settings: Record<string, string> = {};
    for (const r of settingRows) settings[r.setting_key] = r.setting_value;

    return jsonOk({ plans, faqs, coupons, settings });
  } catch (err) {
    console.error("Admin CMS GET error:", err);
    return jsonError("Failed to fetch CMS data", 500);
  }
}
