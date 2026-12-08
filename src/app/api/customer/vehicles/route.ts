import { NextRequest } from "next/server";
import { assertCsrf, jsonError, jsonOk } from "@/lib/api-helpers";
import { getCustomerSession } from "@/lib/auth";
import { getCustomerEntitlement } from "@/lib/customer-helpers";
import { execute, getDb, queryOne } from "@/lib/db";
import { buildPublicQrUrl, generateUniqueQrUid, getRequestOrigin } from "@/lib/qr";
import { vehicleCreateSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  try {
    const session = await getCustomerSession();
    if (!session) return jsonError("Unauthorized", 401);
    const csrfErr = assertCsrf(req, session.csrfToken);
    if (csrfErr) return csrfErr;

    const body = await req.json().catch(() => null);
    const parsed = vehicleCreateSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message || "Invalid vehicle details", 400);
    }

    const db = await getDb();
    const entitlement = await getCustomerEntitlement(db, session.user.id);
    if (!entitlement) {
      return jsonError("No active plan found", 400);
    }

    const countRow = await queryOne<{ cnt: number }>(
      db,
      "SELECT COUNT(*) AS cnt FROM vehicles WHERE user_id = ?",
      [session.user.id]
    );
    const currentCount = countRow?.cnt ?? 0;
    if (currentCount >= entitlement.plan.max_vehicles) {
      return jsonError(
        `Your ${entitlement.plan.name} plan allows up to ${entitlement.plan.max_vehicles} vehicle(s). Upgrade to Family plan for up to 3 vehicles.`,
        403
      );
    }

    const vRes = await execute(
      db,
      `INSERT INTO vehicles (user_id, owner_name, registration_number, model, vehicle_type, blood_group, emergency_instructions)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        session.user.id,
        parsed.data.owner_name,
        parsed.data.registration_number,
        parsed.data.model,
        parsed.data.vehicle_type,
        parsed.data.blood_group || null,
        parsed.data.emergency_instructions || null,
      ]
    );
    const vehicleId = vRes.last_row_id!;

    const qrUid = await generateUniqueQrUid(db);
    const qrUrl = buildPublicQrUrl(qrUid, getRequestOrigin(req));
    const status = entitlement.isPaymentVerified ? "active" : "pending";
    const activatedAt = entitlement.isPaymentVerified ? new Date().toISOString() : null;

    await execute(
      db,
      `INSERT INTO qr_codes (qr_uid, vehicle_id, user_id, status, qr_url, activated_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [qrUid, vehicleId, session.user.id, status, qrUrl, activatedAt]
    );

    return jsonOk({ success: true, vehicle_id: vehicleId, qr_uid: qrUid, status }, 201);
  } catch (err) {
    console.error("Add vehicle error:", err);
    return jsonError("Failed to add vehicle", 500);
  }
}
