import { NextRequest } from "next/server";
import { z } from "zod";
import { assertCsrf, jsonError, jsonOk } from "@/lib/api-helpers";
import { getAdminSession } from "@/lib/auth";
import { execute, getDb } from "@/lib/db";

const schema = z.object({
  status: z.enum(["open", "resolved"]),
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
    const reportId = Number(id);
    if (!Number.isInteger(reportId) || reportId <= 0) return jsonError("Invalid report ID", 400);

    const body = await req.json().catch(() => null);
    const parsed = schema.safeParse(body);
    if (!parsed.success) return jsonError("Invalid report status", 400);

    const db = await getDb();
    await execute(db, "UPDATE qr_reports SET status = ? WHERE id = ?", [
      parsed.data.status,
      reportId,
    ]);
    return jsonOk({ success: true });
  } catch (err) {
    console.error("Update report status error:", err);
    return jsonError("Failed to update report", 500);
  }
}
