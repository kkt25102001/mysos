import { NextRequest } from "next/server";
import { z } from "zod";
import { assertCsrf, jsonError, jsonOk } from "@/lib/api-helpers";
import { getAdminSession } from "@/lib/auth";
import { ORDER_STATUSES } from "@/lib/constants";
import { execute, getDb, queryAll, queryOne } from "@/lib/db";
import { buildPublicQrUrl, generateUniqueQrUid, getRequestOrigin } from "@/lib/qr";

const patchSchema = z.object({
  order_status: z.enum(ORDER_STATUSES).optional(),
  payment_status: z.enum(["unpaid", "pending_verification", "paid"]).optional(),
  transaction_ref: z.string().trim().max(80).optional(),
  admin_notes: z.string().trim().max(500).optional(),
  approve_and_activate_qr: z.boolean().optional(),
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
    const orderId = Number(id);
    if (!Number.isInteger(orderId) || orderId <= 0) return jsonError("Invalid order ID", 400);

    const body = await req.json().catch(() => null);
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) return jsonError("Invalid order update payload", 400);

    const db = await getDb();
    const order = await queryOne<{
      id: number;
      user_id: number;
      order_status: string;
      admin_notes: string | null;
    }>(db, "SELECT id, user_id, order_status, admin_notes FROM orders WHERE id = ?", [orderId]);
    if (!order) return jsonError("Order not found", 404);

    const payment = await queryOne<{
      id: number;
      payment_status: string;
      transaction_ref: string | null;
    }>(db, "SELECT id, payment_status, transaction_ref FROM payments WHERE order_id = ?", [orderId]);

    const nextOrderStatus = parsed.data.approve_and_activate_qr
      ? "payment_verified"
      : (parsed.data.order_status ?? order.order_status);

    const nextPaymentStatus = parsed.data.approve_and_activate_qr
      ? "paid"
      : (parsed.data.payment_status ?? payment?.payment_status ?? "unpaid");

    await execute(
      db,
      `UPDATE orders
       SET order_status = ?, admin_notes = ?, updated_at = datetime('now')
       WHERE id = ?`,
      [nextOrderStatus, parsed.data.admin_notes ?? order.admin_notes, orderId]
    );

    if (payment) {
      const nextRef =
        parsed.data.transaction_ref !== undefined
          ? parsed.data.transaction_ref || null
          : payment.transaction_ref;

      const verifiedAt = nextPaymentStatus === "paid" ? new Date().toISOString() : null;
      const verifiedBy = nextPaymentStatus === "paid" ? session.admin.id : null;

      await execute(
        db,
        `UPDATE payments
         SET payment_status = ?, transaction_ref = ?, verified_at = ?, verified_by_admin_id = ?,
             updated_at = datetime('now')
         WHERE id = ?`,
        [nextPaymentStatus, nextRef, verifiedAt, verifiedBy, payment.id]
      );
    }

    // Automatically generate & activate QR codes when order is approved / payment verified
    const shouldActivateQr =
      parsed.data.approve_and_activate_qr ||
      nextPaymentStatus === "paid" ||
      ["payment_verified", "processing", "dispatched", "delivered"].includes(nextOrderStatus);

    if (shouldActivateQr) {
      const vehicles = await queryAll<{ id: number }>(
        db,
        "SELECT id FROM vehicles WHERE user_id = ?",
        [order.user_id]
      );

      for (const v of vehicles) {
        const qr = await queryOne<{ id: number; qr_uid: string; status: string }>(
          db,
          "SELECT id, qr_uid, status FROM qr_codes WHERE vehicle_id = ?",
          [v.id]
        );

        if (!qr) {
          const qrUid = await generateUniqueQrUid(db);
          const qrUrl = buildPublicQrUrl(qrUid, getRequestOrigin(req));
          await execute(
            db,
            `INSERT INTO qr_codes (qr_uid, vehicle_id, user_id, status, qr_url, activated_at)
             VALUES (?, ?, ?, 'active', ?, datetime('now'))`,
            [qrUid, v.id, order.user_id, qrUrl]
          );
        } else if (qr.status === "pending") {
          await execute(
            db,
            `UPDATE qr_codes
             SET status = 'active', activated_at = datetime('now'), updated_at = datetime('now')
             WHERE id = ?`,
            [qr.id]
          );
        }
      }
    }

    return jsonOk({ success: true });
  } catch (err) {
    console.error("Admin order patch error:", err);
    return jsonError("Failed to update order", 500);
  }
}
