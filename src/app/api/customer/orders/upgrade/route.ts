import crypto from "node:crypto";
import { NextRequest } from "next/server";
import { z } from "zod";
import { assertCsrf, jsonError, jsonOk } from "@/lib/api-helpers";
import { getCustomerSession } from "@/lib/auth";
import { execute, getDb, queryOne } from "@/lib/db";

const schema = z.object({
  plan_slug: z.enum(["basic", "premium", "family"]),
  payment_method: z.enum(["upi", "cash"]),
  transaction_ref: z.string().trim().max(80).optional().or(z.literal("")),
});

export async function POST(req: NextRequest) {
  try {
    const session = await getCustomerSession();
    if (!session) return jsonError("Unauthorized", 401);
    const csrfErr = assertCsrf(req, session.csrfToken);
    if (csrfErr) return csrfErr;

    const body = await req.json().catch(() => null);
    const parsed = schema.safeParse(body);
    if (!parsed.success) return jsonError("Invalid upgrade order request", 400);

    const db = await getDb();
    const plan = await queryOne<{ id: number; price_inr: number }>(
      db,
      "SELECT id, price_inr FROM plans WHERE slug = ? AND is_active = 1",
      [parsed.data.plan_slug]
    );
    if (!plan) return jsonError("Plan not found", 404);

    const orderNumber = `SEQ-${new Date().getFullYear()}-${crypto
      .randomBytes(3)
      .toString("hex")
      .toUpperCase()}`;

    const orderRes = await execute(
      db,
      `INSERT INTO orders (
         order_number, user_id, plan_id, subtotal_amount, discount_amount, total_amount,
         payment_method, order_status, shipping_city, shipping_state
       ) VALUES (?, ?, ?, ?, 0, ?, ?, 'pending_payment', ?, ?)`,
      [
        orderNumber,
        session.user.id,
        plan.id,
        plan.price_inr,
        plan.price_inr,
        parsed.data.payment_method,
        session.user.city,
        session.user.state,
      ]
    );

    const upiRow = await queryOne<{ setting_value: string }>(
      db,
      "SELECT setting_value FROM website_settings WHERE setting_key = 'upi_id'"
    );

    await execute(
      db,
      `INSERT INTO payments (order_id, user_id, amount, method, payment_status, transaction_ref, upi_id)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        orderRes.last_row_id!,
        session.user.id,
        plan.price_inr,
        parsed.data.payment_method,
        parsed.data.transaction_ref ? "pending_verification" : "unpaid",
        parsed.data.transaction_ref || null,
        parsed.data.payment_method === "upi" ? upiRow?.setting_value || null : null,
      ]
    );

    return jsonOk({ success: true, order_number: orderNumber }, 201);
  } catch (err) {
    console.error("Upgrade order error:", err);
    return jsonError("Failed to place plan order", 500);
  }
}
