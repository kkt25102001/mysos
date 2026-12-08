import { NextRequest } from "next/server";
import { z } from "zod";
import { jsonError, jsonOk } from "@/lib/api-helpers";
import { getDb, queryOne } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";

const schema = z.object({
  code: z.string().trim().min(2).max(40).transform((s) => s.toUpperCase()),
  plan_slug: z.enum(["basic", "premium", "family"]),
});

export async function POST(req: NextRequest) {
  try {
    await ensureSeeded();
    const body = await req.json().catch(() => null);
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return jsonError("Invalid coupon request", 400);
    }

    const db = await getDb();
    const plan = await queryOne<{ id: number; price_inr: number }>(
      db,
      "SELECT id, price_inr FROM plans WHERE slug = ? AND is_active = 1",
      [parsed.data.plan_slug]
    );
    if (!plan) {
      return jsonError("Selected plan not found", 404);
    }

    const coupon = await queryOne<{
      code: string;
      discount_type: "percent" | "flat";
      discount_value: number;
      min_order_amount: number;
      max_uses: number;
      used_count: number;
      is_active: number;
      expires_at: string | null;
    }>(db, "SELECT * FROM coupons WHERE code = ?", [parsed.data.code]);

    if (!coupon || coupon.is_active !== 1) {
      return jsonError("Coupon code is invalid or inactive", 404);
    }
    if (coupon.used_count >= coupon.max_uses) {
      return jsonError("This coupon has reached its usage limit", 400);
    }
    if (coupon.expires_at && coupon.expires_at < new Date().toISOString()) {
      return jsonError("This coupon has expired", 400);
    }
    if (plan.price_inr < coupon.min_order_amount) {
      return jsonError(
        `Minimum order amount of ₹${coupon.min_order_amount} required for this coupon`,
        400
      );
    }

    const discountAmount =
      coupon.discount_type === "percent"
        ? Math.min(plan.price_inr, Math.round((plan.price_inr * coupon.discount_value) / 100))
        : Math.min(plan.price_inr, coupon.discount_value);

    return jsonOk({
      valid: true,
      code: coupon.code,
      discount_type: coupon.discount_type,
      discount_value: coupon.discount_value,
      discount_amount: discountAmount,
      final_amount: Math.max(0, plan.price_inr - discountAmount),
    });
  } catch (err) {
    console.error("Validate coupon error:", err);
    return jsonError("Failed to validate coupon", 500);
  }
}
