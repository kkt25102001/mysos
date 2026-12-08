import { NextRequest } from "next/server";
import { assertCsrf, jsonError, jsonOk } from "@/lib/api-helpers";
import { getCustomerSession } from "@/lib/auth";
import { execute, getDb, queryOne } from "@/lib/db";
import { profileUpdateSchema } from "@/lib/validation";

export async function PUT(req: NextRequest) {
  try {
    const session = await getCustomerSession();
    if (!session) return jsonError("Unauthorized", 401);
    const csrfErr = assertCsrf(req, session.csrfToken);
    if (csrfErr) return csrfErr;

    const body = await req.json().catch(() => null);
    const parsed = profileUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message || "Invalid profile details", 400);
    }

    const db = await getDb();
    const email = parsed.data.email ? parsed.data.email.toLowerCase() : null;

    if (email) {
      const conflict = await queryOne<{ id: number }>(
        db,
        "SELECT id FROM users WHERE LOWER(email) = ? AND id != ?",
        [email, session.user.id]
      );
      if (conflict) {
        return jsonError("This email address is already in use", 409);
      }
    }

    await execute(
      db,
      `UPDATE users
       SET full_name = ?, city = ?, state = ?, email = ?, updated_at = datetime('now')
       WHERE id = ?`,
      [parsed.data.full_name, parsed.data.city, parsed.data.state, email, session.user.id]
    );

    const v = parsed.data.visibility;
    await execute(
      db,
      `UPDATE customer_settings
       SET show_owner_name = ?, show_vehicle_number = ?, show_phone_numbers = ?,
           mask_phone_digits = ?, show_whatsapp_buttons = ?, show_blood_group = ?,
           show_city_state = ?, updated_at = datetime('now')
       WHERE user_id = ?`,
      [
        v.show_owner_name ? 1 : 0,
        v.show_vehicle_number ? 1 : 0,
        v.show_phone_numbers ? 1 : 0,
        v.mask_phone_digits ? 1 : 0,
        v.show_whatsapp_buttons ? 1 : 0,
        v.show_blood_group ? 1 : 0,
        v.show_city_state ? 1 : 0,
        session.user.id,
      ]
    );

    return jsonOk({ success: true });
  } catch (err) {
    console.error("Update profile error:", err);
    return jsonError("Failed to update profile", 500);
  }
}
