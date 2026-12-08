import { NextRequest } from "next/server";
import { z } from "zod";
import { assertCsrf, jsonError, jsonOk } from "@/lib/api-helpers";
import { getCustomerSession } from "@/lib/auth";
import { getCustomerEntitlement } from "@/lib/customer-helpers";
import { execute, getDb, queryOne } from "@/lib/db";
import { emergencyContactInputSchema } from "@/lib/validation";

const schema = z.object({
  contacts: z.array(emergencyContactInputSchema).min(1).max(5),
});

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
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message || "Invalid contacts list", 400);
    }

    const db = await getDb();
    const vehicle = await queryOne<{ id: number }>(
      db,
      "SELECT id FROM vehicles WHERE id = ? AND user_id = ?",
      [id, session.user.id]
    );
    if (!vehicle) return jsonError("Vehicle not found", 404);

    const entitlement = await getCustomerEntitlement(db, session.user.id);
    const maxContacts = entitlement?.plan.max_contacts_per_vehicle ?? 2;
    if (parsed.data.contacts.length > maxContacts) {
      return jsonError(
        `Your ${entitlement?.plan.name || "current"} plan allows up to ${maxContacts} emergency contacts per vehicle.`,
        400
      );
    }

    await execute(
      db,
      "DELETE FROM emergency_contacts WHERE vehicle_id = ? AND user_id = ?",
      [id, session.user.id]
    );

    for (const c of parsed.data.contacts) {
      await execute(
        db,
        `INSERT INTO emergency_contacts (vehicle_id, user_id, name, relationship, mobile, priority, whatsapp_enabled)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          id,
          session.user.id,
          c.name,
          c.relationship,
          c.mobile,
          c.priority,
          c.whatsapp_enabled === false ? 0 : 1,
        ]
      );
    }

    return jsonOk({ success: true });
  } catch (err) {
    console.error("Update contacts error:", err);
    return jsonError("Failed to update emergency contacts", 500);
  }
}
