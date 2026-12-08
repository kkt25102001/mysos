import { NextRequest } from "next/server";
import { jsonError, jsonOk } from "@/lib/api-helpers";
import { createSession, setSessionCookie, verifyPassword } from "@/lib/auth";
import { execute, getDb, queryOne } from "@/lib/db";
import { checkRateLimit, getClientIp, hashIp } from "@/lib/rate-limit";
import { ensureSeeded } from "@/lib/seed";
import { adminLoginSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  try {
    await ensureSeeded();
    const ipHash = hashIp(getClientIp(req));
    const rl = await checkRateLimit("admin_login", ipHash, 10, 15 * 60 * 1000);
    if (!rl.allowed) {
      return jsonError("Too many admin login attempts. Wait 15 minutes and try again.", 429);
    }

    const body = await req.json().catch(() => null);
    const parsed = adminLoginSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("Invalid credentials format", 400);
    }

    const db = await getDb();
    const admin = await queryOne<{
      id: number;
      username: string;
      email: string;
      full_name: string;
      password_hash: string;
      role: string;
      is_active: number;
    }>(
      db,
      `SELECT id, username, email, full_name, password_hash, role, is_active
       FROM admin_users
       WHERE LOWER(username) = LOWER(?) OR LOWER(email) = LOWER(?)
       LIMIT 1`,
      [parsed.data.identifier, parsed.data.identifier]
    );

    if (!admin || admin.is_active !== 1) {
      return jsonError("Invalid admin username/email or password", 401);
    }

    const valid = await verifyPassword(parsed.data.password, admin.password_hash);
    if (!valid) {
      return jsonError("Invalid admin username/email or password", 401);
    }

    await execute(db, "UPDATE admin_users SET last_login_at = datetime('now') WHERE id = ?", [
      admin.id,
    ]);

    const session = await createSession("admin", admin.id);
    await setSessionCookie("admin", session.signedValue);

    return jsonOk({
      success: true,
      admin: {
        id: admin.id,
        username: admin.username,
        email: admin.email,
        full_name: admin.full_name,
        role: admin.role,
      },
      csrf_token: session.csrfToken,
    });
  } catch (err) {
    console.error("Admin login error:", err);
    return jsonError("Admin login failed", 500);
  }
}
