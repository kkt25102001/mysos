import { NextRequest, NextResponse } from "next/server";
import { escapeCsvCell, jsonError } from "@/lib/api-helpers";
import { getAdminSession } from "@/lib/auth";
import { getDb, queryAll } from "@/lib/db";

export async function GET(req: NextRequest) {
  try {
    const session = await getAdminSession();
    if (!session) return jsonError("Unauthorized", 401);

    const statusFilter = (req.nextUrl.searchParams.get("status") || "").trim();
    const batchFilter = (req.nextUrl.searchParams.get("batch") || "").trim();

    const conditions: string[] = [];
    const params: unknown[] = [];
    if (statusFilter && statusFilter !== "all") {
      conditions.push("i.status = ?");
      params.push(statusFilter);
    }
    if (batchFilter && batchFilter !== "all") {
      conditions.push("i.batch_code = ?");
      params.push(batchFilter);
    }
    const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const db = await getDb();
    const rows = await queryAll<{
      serial_number: string;
      qr_uid: string;
      qr_url: string;
      batch_code: string;
      status: string;
      order_number: string | null;
      customer_name: string | null;
      customer_mobile: string | null;
      registration_number: string | null;
      replaced_by_qr_uid: string | null;
      activated_at: string | null;
      created_at: string;
    }>(
      db,
      `SELECT i.serial_number, i.qr_uid, i.qr_url, i.batch_code, i.status,
              o.order_number, u.full_name AS customer_name, u.mobile AS customer_mobile,
              v.registration_number, i.replaced_by_qr_uid, i.activated_at, i.created_at
       FROM qr_inventory i
       LEFT JOIN orders o ON o.id = i.assigned_order_id
       LEFT JOIN users u ON u.id = i.user_id
       LEFT JOIN vehicles v ON v.id = i.vehicle_id
       ${where}
       ORDER BY i.id ASC`,
      params
    );

    const header = [
      "Serial Number",
      "QR UID",
      "Permanent URL",
      "Batch Code",
      "Status",
      "Assigned Order",
      "Customer",
      "Mobile",
      "Vehicle Reg No",
      "Replaced By",
      "Activated At",
      "Created At",
    ].join(",");

    const lines = rows.map((r) =>
      [
        escapeCsvCell(r.serial_number),
        escapeCsvCell(r.qr_uid),
        escapeCsvCell(r.qr_url),
        escapeCsvCell(r.batch_code),
        escapeCsvCell(r.status),
        escapeCsvCell(r.order_number || ""),
        escapeCsvCell(r.customer_name || ""),
        escapeCsvCell(r.customer_mobile || ""),
        escapeCsvCell(r.registration_number || ""),
        escapeCsvCell(r.replaced_by_qr_uid || ""),
        escapeCsvCell(r.activated_at || ""),
        escapeCsvCell(r.created_at),
      ].join(",")
    );

    const csv = [header, ...lines].join("\r\n");

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="qr-sticker-inventory-${new Date()
          .toISOString()
          .slice(0, 10)}.csv"`,
      },
    });
  } catch (err) {
    console.error("Inventory CSV export error:", err);
    return jsonError("Failed to export inventory CSV", 500);
  }
}
