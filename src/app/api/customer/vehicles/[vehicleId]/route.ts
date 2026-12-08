import { NextRequest } from "next/server";
import { assertCsrf, jsonError, jsonOk } from "@/lib/api-helpers";
import { getCustomerSession } from "@/lib/auth";
import { execute, getDb, queryOne } from "@/lib/db";
import { vehicleCreateSchema } from "@/lib/validation";

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ vehicleId: string }> }
) {
  try {
    const session = await getCustomerSession();
    if (!session) return jsonError("Unauthorized", 401);
    const csrfErr = assertCsrf(req, session.csrfToken);
    if (csrfErr) return csrfErr;

    const { vehicleId } = await context.params;
    const id = Number(vehicleId);
    if (!Number.isInteger(id) || id <= 0) return jsonError("Invalid vehicle ID", 400);

    const body = await req.json().catch(() => null);
    const parsed = vehicleCreateSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message || "Invalid vehicle details", 400);
    }

    const db = await getDb();
    const existing = await queryOne<{ id: number }>(
      db,
      "SELECT id FROM vehicles WHERE id = ? AND user_id = ?",
      [id, session.user.id]
    );
    if (!existing) return jsonError("Vehicle not found", 404);

    await execute(
      db,
      `UPDATE vehicles
       SET owner_name = ?, registration_number = ?, model = ?, vehicle_type = ?,
           blood_group = ?, emergency_instructions = ?, updated_at = datetime('now')
       WHERE id = ? AND user_id = ?`,
      [
        parsed.data.owner_name,
        parsed.data.registration_number,
        parsed.data.model,
        parsed.data.vehicle_type,
        parsed.data.blood_group || null,
        parsed.data.emergency_instructions || null,
        id,
        session.user.id,
      ]
    );

    return jsonOk({ success: true });
  } catch (err) {
    console.error("Update vehicle error:", err);
    return jsonError("Failed to update vehicle", 500);
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ vehicleId: string }> }
) {
  try {
    const session = await getCustomerSession();
    if (!session) return jsonError("Unauthorized", 401);
    const csrfErr = assertCsrf(req, session.csrfToken);
    if (csrfErr) return csrfErr;

    const { vehicleId } = await context.params;
    const id = Number(vehicleId);
    if (!Number.isInteger(id) || id <= 0) return jsonError("Invalid vehicle ID", 400);

    const db = await getDb();
    const countRow = await queryOne<{ cnt: number }>(
      db,
      "SELECT COUNT(*) AS cnt FROM vehicles WHERE user_id = ?",
      [session.user.id]
    );
    if ((countRow?.cnt ?? 0) <= 1) {
      return jsonError("At least one vehicle must remain on your account.", 400);
    }

    const res = await execute(
      db,
      "DELETE FROM vehicles WHERE id = ? AND user_id = ?",
      [id, session.user.id]
    );
    if (!res.changes) return jsonError("Vehicle not found", 404);

    return jsonOk({ success: true });
  } catch (err) {
    console.error("Delete vehicle error:", err);
    return jsonError("Failed to delete vehicle", 500);
  }
}
