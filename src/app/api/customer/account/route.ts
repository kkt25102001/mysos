import { NextRequest } from "next/server";
import { assertCsrf, jsonError, jsonOk } from "@/lib/api-helpers";
import { clearSessionCookie, getCustomerSession } from "@/lib/auth";
import { execute, getDb } from "@/lib/db";

export async function DELETE(req: NextRequest) {
  try {
    const session = await getCustomerSession();
    if (!session) return jsonError("Unauthorized", 401);
    const csrfErr = assertCsrf(req, session.csrfToken);
    if (csrfErr) return csrfErr;

    const db = await getDb();
    await execute(db, "DELETE FROM sessions WHERE subject_type = 'customer' AND subject_id = ?", [
      session.user.id,
    ]);
    await execute(db, "DELETE FROM users WHERE id = ?", [session.user.id]);
    await clearSessionCookie("customer");

    return jsonOk({ success: true });
  } catch (err) {
    console.error("Delete account error:", err);
    return jsonError("Failed to delete account", 500);
  }
}
