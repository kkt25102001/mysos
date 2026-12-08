import { NextRequest } from "next/server";
import { z } from "zod";
import { assertCsrf, jsonError, jsonOk } from "@/lib/api-helpers";
import { getCustomerSession, hashPassword, verifyPassword } from "@/lib/auth";
import { execute, getDb, queryOne } from "@/lib/db";

const schema = z.object({
  current_password: z.string().min(1),
  new_password: z.string().min(8, "New password must be at least 8 characters").max(100),
});

export async function POST(req: NextRequest) {
  try {
    const session = await getCustomerSession();
    if (!session) return jsonError("Unauthorized", 401);
    const csrfErr = assertCsrf(req, session.csrfToken);
    if (csrfErr) return csrfErr;

    const body = await req.json().catch(() => null);
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message || "Invalid password input", 400);
    }

    const db = await getDb();
    const user = await queryOne<{ password_hash: string }>(
      db,
      "SELECT password_hash FROM users WHERE id = ?",
      [session.user.id]
    );
    if (!user) return jsonError("User not found", 404);

    const ok = await verifyPassword(parsed.data.current_password, user.password_hash);
    if (!ok) return jsonError("Current password is incorrect", 400);

    const newHash = await hashPassword(parsed.data.new_password);
    await execute(
      db,
      "UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?",
      [newHash, session.user.id]
    );

    return jsonOk({ success: true });
  } catch (err) {
    console.error("Password update error:", err);
    return jsonError("Failed to update password", 500);
  }
}
