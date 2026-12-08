import { NextResponse } from "next/server";
import { escapeCsvCell, jsonError } from "@/lib/api-helpers";
import { getAdminSession } from "@/lib/auth";
import { getDb, queryAll } from "@/lib/db";

export async function GET() {
  try {
    const session = await getAdminSession();
    if (!session) return jsonError("Unauthorized", 401);

    const db = await getDb();
    const rows = await queryAll<{
      id: number;
      full_name: string;
      mobile: string;
      email: string | null;
      city: string;
      state: string;
      is_blocked: number;
      created_at: string;
      vehicles: string | null;
      qr_uids: string | null;
    }>(
      db,
      `SELECT u.id, u.full_name, u.mobile, u.email, u.city, u.state, u.is_blocked, u.created_at,
              GROUP_CONCAT(DISTINCT v.registration_number || ' (' || v.model || ')') AS vehicles,
              GROUP_CONCAT(DISTINCT qr.qr_uid || ':' || qr.status) AS qr_uids
       FROM users u
       LEFT JOIN vehicles v ON v.user_id = u.id
       LEFT JOIN qr_codes qr ON qr.user_id = u.id
       GROUP BY u.id
       ORDER BY u.id DESC`
    );

    const header = [
      "Customer ID",
      "Full Name",
      "Mobile",
      "Email",
      "City",
      "State",
      "Status",
      "Vehicles",
      "QR Codes",
      "Registered At",
    ].join(",");

    const lines = rows.map((r) =>
      [
        escapeCsvCell(r.id),
        escapeCsvCell(r.full_name),
        escapeCsvCell(r.mobile),
        escapeCsvCell(r.email || ""),
        escapeCsvCell(r.city),
        escapeCsvCell(r.state),
        escapeCsvCell(r.is_blocked ? "Blocked" : "Active"),
        escapeCsvCell(r.vehicles || ""),
        escapeCsvCell(r.qr_uids || ""),
        escapeCsvCell(r.created_at),
      ].join(",")
    );

    const csv = [header, ...lines].join("\r\n");

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="smart-emergency-qr-customers-${new Date()
          .toISOString()
          .slice(0, 10)}.csv"`,
      },
    });
  } catch (err) {
    console.error("CSV export error:", err);
    return jsonError("Failed to export customer CSV", 500);
  }
}
