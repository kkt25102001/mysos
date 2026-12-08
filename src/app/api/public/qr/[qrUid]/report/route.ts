import { NextRequest } from "next/server";
import { jsonError, jsonOk } from "@/lib/api-helpers";
import { execute, getDb, queryOne } from "@/lib/db";
import { checkRateLimit, getClientIp, hashIp } from "@/lib/rate-limit";
import { ensureSeeded } from "@/lib/seed";
import { qrReportSchema } from "@/lib/validation";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ qrUid: string }> }
) {
  try {
    await ensureSeeded();
    const { qrUid } = await context.params;
    const ipHash = hashIp(getClientIp(req));
    const rl = await checkRateLimit("qr_report", `${ipHash}:${qrUid}`, 5, 60 * 60 * 1000);
    if (!rl.allowed) {
      return jsonError("Too many reports submitted. Please try again later.", 429);
    }

    const body = await req.json().catch(() => null);
    const parsed = qrReportSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message || "Invalid report details", 400);
    }

    const db = await getDb();
    const qr = await queryOne<{ id: number }>(
      db,
      "SELECT id FROM qr_codes WHERE qr_uid = ? LIMIT 1",
      [qrUid]
    );
    if (!qr) {
      return jsonError("QR code not found", 404);
    }

    await execute(
      db,
      `INSERT INTO qr_reports (qr_uid, report_type, notes, reporter_contact)
       VALUES (?, ?, ?, ?)`,
      [qrUid, parsed.data.report_type, parsed.data.notes, parsed.data.reporter_contact || null]
    );

    return jsonOk({
      success: true,
      message: "Report submitted. Our support team will inspect this QR sticker shortly.",
    });
  } catch (err) {
    console.error("QR report error:", err);
    return jsonError("Failed to submit QR report", 500);
  }
}
