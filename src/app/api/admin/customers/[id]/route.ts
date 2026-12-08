import { NextRequest } from "next/server";
import { z } from "zod";
import { assertCsrf, jsonError, jsonOk } from "@/lib/api-helpers";
import { getAdminSession, hashPassword } from "@/lib/auth";
import { execute, getDb, queryAll, queryOne } from "@/lib/db";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getAdminSession();
    if (!session) return jsonError("Unauthorized", 401);

    const { id } = await context.params;
    const customerId = Number(id);
    if (!Number.isInteger(customerId) || customerId <= 0) {
      return jsonError("Invalid customer ID", 400);
    }

    const db = await getDb();
    const customer = await queryOne(
      db,
      "SELECT id, full_name, mobile, email, city, state, is_blocked, created_at FROM users WHERE id = ?",
      [customerId]
    );
    if (!customer) return jsonError("Customer not found", 404);

    const vehicles = await queryAll(
      db,
      `SELECT v.*, qr.qr_uid, qr.status AS qr_status, qr.qr_url
       FROM vehicles v
       LEFT JOIN qr_codes qr ON qr.vehicle_id = v.id
       WHERE v.user_id = ?
       ORDER BY v.id ASC`,
      [customerId]
    );

    const contacts = await queryAll(
      db,
      "SELECT * FROM emergency_contacts WHERE user_id = ? ORDER BY vehicle_id ASC, priority ASC",
      [customerId]
    );

    return jsonOk({ customer, vehicles, contacts });
  } catch (err) {
    console.error("Admin customer detail error:", err);
    return jsonError("Failed to load customer details", 500);
  }
}

const patchSchema = z.object({
  full_name: z.string().trim().min(2).max(100).optional(),
  city: z.string().trim().min(2).max(80).optional(),
  state: z.string().trim().min(2).max(80).optional(),
  email: z.string().trim().email().optional().or(z.literal("")),
  is_blocked: z.boolean().optional(),
  new_password: z.string().min(8).max(100).optional().or(z.literal("")),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getAdminSession();
    if (!session) return jsonError("Unauthorized", 401);
    const csrfErr = assertCsrf(req, session.csrfToken);
    if (csrfErr) return csrfErr;

    const { id } = await context.params;
    const customerId = Number(id);
    if (!Number.isInteger(customerId) || customerId <= 0) {
      return jsonError("Invalid customer ID", 400);
    }

    const body = await req.json().catch(() => null);
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) return jsonError("Invalid update payload", 400);

    const db = await getDb();
    const existing = await queryOne<{
      id: number;
      full_name: string;
      city: string;
      state: string;
      email: string | null;
      is_blocked: number;
    }>(db, "SELECT id, full_name, city, state, email, is_blocked FROM users WHERE id = ?", [
      customerId,
    ]);
    if (!existing) return jsonError("Customer not found", 404);

    const nextBlocked =
      typeof parsed.data.is_blocked === "boolean"
        ? parsed.data.is_blocked
          ? 1
          : 0
        : existing.is_blocked;

    await execute(
      db,
      `UPDATE users
       SET full_name = ?, city = ?, state = ?, email = ?, is_blocked = ?, updated_at = datetime('now')
       WHERE id = ?`,
      [
        parsed.data.full_name ?? existing.full_name,
        parsed.data.city ?? existing.city,
        parsed.data.state ?? existing.state,
        parsed.data.email === "" ? null : (parsed.data.email ?? existing.email),
        nextBlocked,
        customerId,
      ]
    );

    if (parsed.data.new_password && parsed.data.new_password.length >= 8) {
      const pwHash = await hashPassword(parsed.data.new_password);
      await execute(
        db,
        "UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?",
        [pwHash, customerId]
      );
    }

    if (nextBlocked === 1) {
      await execute(
        db,
        "DELETE FROM sessions WHERE subject_type = 'customer' AND subject_id = ?",
        [customerId]
      );
    }

    return jsonOk({ success: true });
  } catch (err) {
    console.error("Admin customer patch error:", err);
    return jsonError("Failed to update customer", 500);
  }
}
