import { NextRequest } from "next/server";
import { z } from "zod";
import { assertCsrf, jsonError, jsonOk } from "@/lib/api-helpers";
import { getAdminSession } from "@/lib/auth";
import { execute, getDb } from "@/lib/db";

const schema = z.object({
  settings: z.record(z.string().min(1).max(60), z.string().max(1000)),
});

export async function PUT(req: NextRequest) {
  try {
    const session = await getAdminSession();
    if (!session) return jsonError("Unauthorized", 401);
    const csrfErr = assertCsrf(req, session.csrfToken);
    if (csrfErr) return csrfErr;

    const body = await req.json().catch(() => null);
    const parsed = schema.safeParse(body);
    if (!parsed.success) return jsonError("Invalid settings payload", 400);

    const db = await getDb();
    for (const [key, value] of Object.entries(parsed.data.settings)) {
      await execute(
        db,
        `INSERT INTO website_settings (setting_key, setting_value, updated_at)
         VALUES (?, ?, datetime('now'))
         ON CONFLICT(setting_key) DO UPDATE SET setting_value = excluded.setting_value, updated_at = datetime('now')`,
        [key, value]
      );
    }

    return jsonOk({ success: true });
  } catch (err) {
    console.error("Update website settings error:", err);
    return jsonError("Failed to update settings", 500);
  }
}
