import { NextRequest } from "next/server";
import { jsonError, jsonOk } from "@/lib/api-helpers";
import { getAdminSession } from "@/lib/auth";
import { getDb, queryAll } from "@/lib/db";

export async function GET(req: NextRequest) {
  try {
    const session = await getAdminSession();
    if (!session) return jsonError("Unauthorized", 401);

    const q = (req.nextUrl.searchParams.get("q") || "").trim();
    const db = await getDb();

    const params: unknown[] = [];
    let where = "";
    if (q) {
      const like = `%${q}%`;
      where = "WHERE u.full_name LIKE ? OR u.mobile LIKE ? OR u.city LIKE ? OR u.state LIKE ?";
      params.push(like, like, like, like);
    }

    const customers = await queryAll(
      db,
      `SELECT u.id, u.full_name, u.mobile, u.email, u.city, u.state, u.is_blocked, u.created_at,
              (SELECT COUNT(*) FROM vehicles v WHERE v.user_id = u.id) AS vehicle_count,
              (SELECT COUNT(*) FROM emergency_contacts ec WHERE ec.user_id = u.id) AS contact_count,
              (SELECT COUNT(*) FROM qr_codes qr WHERE qr.user_id = u.id AND qr.status = 'active') AS active_qr_count
       FROM users u
       ${where}
       ORDER BY u.id DESC
       LIMIT 200`,
      params
    );

    return jsonOk({ customers });
  } catch (err) {
    console.error("Admin customers error:", err);
    return jsonError("Failed to fetch customers", 500);
  }
}
