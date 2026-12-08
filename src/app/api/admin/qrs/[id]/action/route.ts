import { NextRequest } from "next/server";
import { z } from "zod";
import { assertCsrf, jsonError, jsonOk } from "@/lib/api-helpers";
import { getAdminSession } from "@/lib/auth";
import { execute, getDb, queryOne } from "@/lib/db";
import { buildPublicQrUrl, generateUniqueQrUid, getRequestOrigin } from "@/lib/qr";

const schema = z.object({
  action: z.enum(["activate", "deactivate", "regenerate"]),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getAdminSession();
    if (!session) return jsonError("Unauthorized", 401);
    const csrfErr = assertCsrf(req, session.csrfToken);
    if (csrfErr) return csrfErr;

    const { id } = await context.params;
    const qrId = Number(id);
    if (!Number.isInteger(qrId) || qrId <= 0) return jsonError("Invalid QR ID", 400);

    const body = await req.json().catch(() => null);
    const parsed = schema.safeParse(body);
    if (!parsed.success) return jsonError("Invalid QR action", 400);

    const db = await getDb();
    const qr = await queryOne<{ id: number; qr_uid: string; status: string }>(
      db,
      "SELECT id, qr_uid, status FROM qr_codes WHERE id = ?",
      [qrId]
    );
    if (!qr) return jsonError("QR code not found", 404);

    if (parsed.data.action === "activate") {
      await execute(
        db,
        `UPDATE qr_codes
         SET status = 'active', activated_at = datetime('now'), updated_at = datetime('now')
         WHERE id = ?`,
        [qrId]
      );
      return jsonOk({ success: true, status: "active" });
    }

    if (parsed.data.action === "deactivate") {
      await execute(
        db,
        `UPDATE qr_codes
         SET status = 'inactive', deactivated_at = datetime('now'), updated_at = datetime('now')
         WHERE id = ?`,
        [qrId]
      );
      return jsonOk({ success: true, status: "inactive" });
    }

    // Prevent regenerating a pre-printed physical inventory sticker URL (Requirement 19)
    const invRow = await queryOne<{ id: number }>(
      db,
      "SELECT id FROM qr_inventory WHERE qr_uid = ? LIMIT 1",
      [qr.qr_uid]
    );
    if (invRow) {
      return jsonError(
        "Pre-printed sticker QR URLs cannot be changed after printing. Use Sticker Inventory > Replace instead.",
        400
      );
    }

    // Regenerate new random QR UID
    const newUid = await generateUniqueQrUid(db);
    const newUrl = buildPublicQrUrl(newUid, getRequestOrigin(req));
    await execute(
      db,
      `UPDATE qr_codes
       SET qr_uid = ?, qr_url = ?, regenerated_count = regenerated_count + 1, updated_at = datetime('now')
       WHERE id = ?`,
      [newUid, newUrl, qrId]
    );

    return jsonOk({ success: true, qr_uid: newUid, qr_url: newUrl });
  } catch (err) {
    console.error("Admin QR action error:", err);
    return jsonError("Failed to process QR action", 500);
  }
}
