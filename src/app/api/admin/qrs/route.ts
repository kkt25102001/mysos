import { NextRequest } from "next/server";
import { jsonError, jsonOk } from "@/lib/api-helpers";
import { getAdminSession } from "@/lib/auth";
import { getDb, queryAll } from "@/lib/db";
import { buildPublicQrUrl, generateQrDataUrl, generateQrSvg, getRequestOrigin } from "@/lib/qr";

export async function GET(req: NextRequest) {
  try {
    const session = await getAdminSession();
    if (!session) return jsonError("Unauthorized", 401);

    const db = await getDb();
    const rows = await queryAll<{
      id: number;
      qr_uid: string;
      vehicle_id: number;
      user_id: number;
      status: string;
      qr_url: string;
      activated_at: string | null;
      deactivated_at: string | null;
      regenerated_count: number;
      created_at: string;
      owner_name: string;
      registration_number: string;
      model: string;
      vehicle_type: string;
      customer_name: string;
      customer_mobile: string;
      city: string;
      state: string;
      scan_count: number;
    }>(
      db,
      `SELECT qr.*, v.owner_name, v.registration_number, v.model, v.vehicle_type,
              u.full_name AS customer_name, u.mobile AS customer_mobile, u.city, u.state,
              (SELECT COUNT(*) FROM scan_logs s WHERE s.qr_code_id = qr.id) AS scan_count
       FROM qr_codes qr
       JOIN vehicles v ON v.id = qr.vehicle_id
       JOIN users u ON u.id = qr.user_id
       ORDER BY qr.id DESC
       LIMIT 200`
    );

    const qrs = await Promise.all(
      rows.map(async (row) => {
        const effectiveUrl = buildPublicQrUrl(row.qr_uid, getRequestOrigin(req));
        return {
          ...row,
          qr_url: effectiveUrl,
          qr_svg: await generateQrSvg(effectiveUrl),
          qr_data_url: await generateQrDataUrl(effectiveUrl),
        };
      })
    );

    return jsonOk({ qrs });
  } catch (err) {
    console.error("Admin QRs error:", err);
    return jsonError("Failed to fetch QR codes", 500);
  }
}
