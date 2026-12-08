import { NextRequest } from "next/server";
import { z } from "zod";
import { assertCsrf, jsonError, jsonOk } from "@/lib/api-helpers";
import { getAdminSession } from "@/lib/auth";
import { execute, getDb, queryOne } from "@/lib/db";

const patchSchema = z.object({
  status: z.enum(["available", "reserved", "sold", "blocked", "damaged"]).optional(),
  assigned_order_id: z.number().int().positive().nullable().optional(),
  notes: z.string().trim().max(300).optional(),
  replace_with_qr_uid: z.string().trim().max(32).optional(),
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
    const stickerId = Number(id);
    if (!Number.isInteger(stickerId) || stickerId <= 0) {
      return jsonError("Invalid sticker ID", 400);
    }

    const body = await req.json().catch(() => null);
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("Invalid inventory update payload", 400);
    }

    const db = await getDb();
    const sticker = await queryOne<{
      id: number;
      serial_number: string;
      qr_uid: string;
      qr_url: string;
      status: string;
      assigned_order_id: number | null;
      user_id: number | null;
      vehicle_id: number | null;
      notes: string | null;
    }>(db, "SELECT * FROM qr_inventory WHERE id = ?", [stickerId]);

    if (!sticker) return jsonError("Sticker not found", 404);

    // Handle replacement workflow (block/damage old sticker and link replacement available sticker)
    if (parsed.data.replace_with_qr_uid) {
      const replacementUid = parsed.data.replace_with_qr_uid.trim().toUpperCase();
      const replacement = await queryOne<{
        id: number;
        qr_uid: string;
        qr_url: string;
        status: string;
      }>(db, "SELECT id, qr_uid, qr_url, status FROM qr_inventory WHERE qr_uid = ?", [
        replacementUid,
      ]);

      if (!replacement) {
        return jsonError(`Replacement sticker ${replacementUid} not found`, 404);
      }
      if (replacement.status !== "available") {
        return jsonError(
          `Replacement sticker ${replacementUid} must be 'available' (currently ${replacement.status})`,
          400
        );
      }

      const oldNextStatus =
        parsed.data.status === "blocked" || parsed.data.status === "damaged"
          ? parsed.data.status
          : "damaged";

      await execute(
        db,
        `UPDATE qr_inventory
         SET status = ?, replaced_by_qr_uid = ?, notes = ?, updated_at = datetime('now')
         WHERE id = ?`,
        [
          oldNextStatus,
          replacement.qr_uid,
          parsed.data.notes ?? `Replaced by ${replacement.qr_uid}`,
          sticker.id,
        ]
      );

      // If old sticker was already activated for a vehicle, transfer ownership to the new physical sticker
      if (sticker.status === "activated" && sticker.vehicle_id && sticker.user_id) {
        await execute(
          db,
          `UPDATE qr_codes
           SET status = 'inactive', deactivated_at = datetime('now'), updated_at = datetime('now')
           WHERE qr_uid = ?`,
          [sticker.qr_uid]
        );

        await execute(
          db,
          `UPDATE qr_inventory
           SET status = 'activated', assigned_order_id = ?, user_id = ?, vehicle_id = ?,
               activated_at = datetime('now'), notes = ?, updated_at = datetime('now')
           WHERE id = ?`,
          [
            sticker.assigned_order_id,
            sticker.user_id,
            sticker.vehicle_id,
            `Replacement for ${sticker.qr_uid}`,
            replacement.id,
          ]
        );

        await execute(
          db,
          `UPDATE qr_codes
           SET qr_uid = ?, qr_url = ?, status = 'active', activated_at = datetime('now'),
               updated_at = datetime('now')
           WHERE vehicle_id = ?`,
          [replacement.qr_uid, replacement.qr_url, sticker.vehicle_id]
        );
      } else {
        const nextRepStatus = sticker.assigned_order_id ? "reserved" : "available";
        await execute(
          db,
          `UPDATE qr_inventory
           SET status = ?, assigned_order_id = ?, notes = ?, updated_at = datetime('now')
           WHERE id = ?`,
          [
            nextRepStatus,
            sticker.assigned_order_id,
            `Replacement for ${sticker.qr_uid}`,
            replacement.id,
          ]
        );
      }

      return jsonOk({ success: true, replaced_by_qr_uid: replacement.qr_uid });
    }

    // Standard status / order assignment update
    if (sticker.status === "activated" && parsed.data.status && !["blocked", "damaged"].includes(parsed.data.status)) {
      return jsonError(
        "Activated stickers can only be marked blocked or damaged (or replaced).",
        400
      );
    }

    let nextOrderId = sticker.assigned_order_id;
    let nextStatus = parsed.data.status ?? sticker.status;

    if (parsed.data.assigned_order_id !== undefined) {
      if (parsed.data.assigned_order_id === null) {
        nextOrderId = null;
      } else {
        const order = await queryOne<{ id: number }>(
          db,
          "SELECT id FROM orders WHERE id = ?",
          [parsed.data.assigned_order_id]
        );
        if (!order) return jsonError("Assigned order not found", 404);
        nextOrderId = order.id;
        if (sticker.status === "available" && !parsed.data.status) {
          nextStatus = "reserved";
        }
      }
    }

    await execute(
      db,
      `UPDATE qr_inventory
       SET status = ?, assigned_order_id = ?, notes = ?, updated_at = datetime('now')
       WHERE id = ?`,
      [nextStatus, nextOrderId, parsed.data.notes ?? sticker.notes, sticker.id]
    );

    // If blocking an already activated sticker, also deactivate its qr_codes record
    if ((nextStatus === "blocked" || nextStatus === "damaged") && sticker.status === "activated") {
      await execute(
        db,
        `UPDATE qr_codes
         SET status = 'inactive', deactivated_at = datetime('now'), updated_at = datetime('now')
         WHERE qr_uid = ?`,
        [sticker.qr_uid]
      );
    }

    return jsonOk({ success: true });
  } catch (err) {
    console.error("Admin inventory PATCH error:", err);
    return jsonError("Failed to update inventory sticker", 500);
  }
}
