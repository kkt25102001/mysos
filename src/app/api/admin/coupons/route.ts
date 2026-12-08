import { NextRequest } from "next/server";
import { z } from "zod";
import { assertCsrf, jsonError, jsonOk } from "@/lib/api-helpers";
import { getAdminSession } from "@/lib/auth";
import { execute, getDb, queryOne } from "@/lib/db";

const schema = z.object({
  code: z.string().trim().min(3).max(40).transform((s) => s.toUpperCase()),
  discount_type: z.enum(["percent", "flat"]),
  discount_value: z.coerce.number().int().min(1).max(10000),
  min_order_amount: z.coerce.number().int().min(0).default(0),
  max_uses: z.coerce.number().int().min(1).max(100000).default(100),
});

export async function POST(req: NextRequest) {
  try {
    const session = await getAdminSession();
    if (!session) return jsonError("Unauthorized", 401);
    const csrfErr = assertCsrf(req, session.csrfToken);
    if (csrfErr) return csrfErr;

    const body = await req.json().catch(() => null);
    const parsed = schema.safeParse(body);
    if (!parsed.success) return jsonError(parsed.error.issues[0]?.message || "Invalid coupon", 400);

    const db = await getDb();
    const exists = await queryOne<{ id: number }>(db, "SELECT id FROM coupons WHERE code = ?", [
      parsed.data.code,
    ]);
    if (exists) return jsonError("Coupon code already exists", 409);

    const res = await execute(
      db,
      `INSERT INTO coupons (code, discount_type, discount_value, min_order_amount, max_uses, is_active)
       VALUES (?, ?, ?, ?, ?, 1)`,
      [
        parsed.data.code,
        parsed.data.discount_type,
        parsed.data.discount_value,
        parsed.data.min_order_amount,
        parsed.data.max_uses,
      ]
    );

    return jsonOk({ success: true, id: res.last_row_id }, 201);
  } catch (err) {
    console.error("Create coupon error:", err);
    return jsonError("Failed to create coupon", 500);
  }
}
