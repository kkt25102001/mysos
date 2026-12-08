import { NextRequest } from "next/server";
import { z } from "zod";
import { assertCsrf, jsonError, jsonOk } from "@/lib/api-helpers";
import { getAdminSession } from "@/lib/auth";
import { execute, getDb } from "@/lib/db";

const schema = z.object({
  is_active: z.boolean(),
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
    const couponId = Number(id);
    if (!Number.isInteger(couponId) || couponId <= 0) return jsonError("Invalid coupon ID", 400);

    const body = await req.json().catch(() => null);
    const parsed = schema.safeParse(body);
    if (!parsed.success) return jsonError("Invalid coupon toggle", 400);

    const db = await getDb();
    await execute(db, "UPDATE coupons SET is_active = ? WHERE id = ?", [
      parsed.data.is_active ? 1 : 0,
      couponId,
    ]);
    return jsonOk({ success: true });
  } catch (err) {
    console.error("Toggle coupon error:", err);
    return jsonError("Failed to update coupon", 500);
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getAdminSession();
    if (!session) return jsonError("Unauthorized", 401);
    const csrfErr = assertCsrf(req, session.csrfToken);
    if (csrfErr) return csrfErr;

    const { id } = await context.params;
    const couponId = Number(id);
    if (!Number.isInteger(couponId) || couponId <= 0) return jsonError("Invalid coupon ID", 400);

    const db = await getDb();
    await execute(db, "DELETE FROM coupons WHERE id = ?", [couponId]);
    return jsonOk({ success: true });
  } catch (err) {
    console.error("Delete coupon error:", err);
    return jsonError("Failed to delete coupon", 500);
  }
}
