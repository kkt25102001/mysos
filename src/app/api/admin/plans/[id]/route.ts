import { NextRequest } from "next/server";
import { z } from "zod";
import { assertCsrf, jsonError, jsonOk } from "@/lib/api-helpers";
import { getAdminSession } from "@/lib/auth";
import { execute, getDb, queryOne } from "@/lib/db";

const schema = z.object({
  price_inr: z.coerce.number().int().min(1).max(100000),
  description: z.string().trim().min(5).max(200),
  max_vehicles: z.coerce.number().int().min(1).max(20),
  max_contacts_per_vehicle: z.coerce.number().int().min(1).max(5),
  sticker_count: z.coerce.number().int().min(1).max(20),
  features: z.array(z.string().trim().min(1)).min(1).max(10),
  is_active: z.boolean().optional(),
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
    const planId = Number(id);
    if (!Number.isInteger(planId) || planId <= 0) return jsonError("Invalid plan ID", 400);

    const body = await req.json().catch(() => null);
    const parsed = schema.safeParse(body);
    if (!parsed.success) return jsonError(parsed.error.issues[0]?.message || "Invalid plan fields", 400);

    const db = await getDb();
    const existing = await queryOne<{ id: number }>(db, "SELECT id FROM plans WHERE id = ?", [planId]);
    if (!existing) return jsonError("Plan not found", 404);

    await execute(
      db,
      `UPDATE plans
       SET price_inr = ?, description = ?, max_vehicles = ?, max_contacts_per_vehicle = ?,
           sticker_count = ?, features_json = ?, is_active = ?, updated_at = datetime('now')
       WHERE id = ?`,
      [
        parsed.data.price_inr,
        parsed.data.description,
        parsed.data.max_vehicles,
        parsed.data.max_contacts_per_vehicle,
        parsed.data.sticker_count,
        JSON.stringify(parsed.data.features),
        parsed.data.is_active === false ? 0 : 1,
        planId,
      ]
    );

    return jsonOk({ success: true });
  } catch (err) {
    console.error("Update plan error:", err);
    return jsonError("Failed to update plan", 500);
  }
}
