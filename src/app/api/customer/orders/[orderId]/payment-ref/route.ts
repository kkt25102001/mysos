import { NextRequest } from "next/server";
import { z } from "zod";
import { assertCsrf, jsonError, jsonOk } from "@/lib/api-helpers";
import { getCustomerSession } from "@/lib/auth";
import { execute, getDb, queryOne } from "@/lib/db";

const schema = z.object({
  transaction_ref: z.string().trim().min(4, "Enter a valid UPI/payment reference").max(80),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ orderId: string }> }
) {
  try {
    const session = await getCustomerSession();
    if (!session) return jsonError("Unauthorized", 401);
    const csrfErr = assertCsrf(req, session.csrfToken);
    if (csrfErr) return csrfErr;

    const { orderId } = await context.params;
    const id = Number(orderId);
    if (!Number.isInteger(id) || id <= 0) return jsonError("Invalid order ID", 400);

    const body = await req.json().catch(() => null);
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message || "Invalid transaction reference", 400);
    }

    const db = await getDb();
    const payment = await queryOne<{ id: number; payment_status: string }>(
      db,
      "SELECT id, payment_status FROM payments WHERE order_id = ? AND user_id = ?",
      [id, session.user.id]
    );
    if (!payment) return jsonError("Order payment record not found", 404);
    if (payment.payment_status === "paid") {
      return jsonError("This order payment is already verified", 400);
    }

    await execute(
      db,
      `UPDATE payments
       SET transaction_ref = ?, payment_status = 'pending_verification', updated_at = datetime('now')
       WHERE id = ?`,
      [parsed.data.transaction_ref, payment.id]
    );

    return jsonOk({ success: true });
  } catch (err) {
    console.error("Submit payment ref error:", err);
    return jsonError("Failed to submit payment reference", 500);
  }
}
