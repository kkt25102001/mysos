import { NextRequest } from "next/server";
import { jsonError, jsonOk } from "@/lib/api-helpers";
import { getAdminSession } from "@/lib/auth";
import { getDb, queryAll } from "@/lib/db";

export async function GET(req: NextRequest) {
  try {
    const session = await getAdminSession();
    if (!session) return jsonError("Unauthorized", 401);

    const statusFilter = (req.nextUrl.searchParams.get("status") || "").trim();
    const batchFilter = (req.nextUrl.searchParams.get("batch") || "").trim();
    const q = (req.nextUrl.searchParams.get("q") || "").trim();

    const db = await getDb();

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
    if (q) {
      const like = `%${q}%`;
      conditions.push("(i.serial_number LIKE ? OR i.qr_uid LIKE ? OR i.batch_code LIKE ?)");
      params.push(like, like, like);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const items = await queryAll(
      db,
      `SELECT i.id, i.serial_number, i.qr_uid, i.qr_url, i.batch_code, i.status,
              i.assigned_order_id, i.user_id, i.vehicle_id, i.replaced_by_qr_uid,
              i.notes, i.activated_at, i.created_at,
              o.order_number,
              u.full_name AS customer_name, u.mobile AS customer_mobile,
              v.registration_number, v.model
       FROM qr_inventory i
       LEFT JOIN orders o ON o.id = i.assigned_order_id
       LEFT JOIN users u ON u.id = i.user_id
       LEFT JOIN vehicles v ON v.id = i.vehicle_id
       ${where}
       ORDER BY i.id DESC
       LIMIT 500`,
      params
    );

    const countsRows = await queryAll<{ status: string; cnt: number }>(
      db,
      "SELECT status, COUNT(*) AS cnt FROM qr_inventory GROUP BY status"
    );

    const summary = {
      total: 0,
      available: 0,
      reserved: 0,
      sold: 0,
      activated: 0,
      blocked: 0,
      damaged: 0,
    };

    for (const r of countsRows) {
      const key = r.status as keyof typeof summary;
      if (key in summary && key !== "total") {
        summary[key] = r.cnt;
      }
      summary.total += r.cnt;
    }

    const batches = await queryAll<{
      batch_code: string;
      cnt: number;
      created_at: string;
    }>(
      db,
      `SELECT batch_code, COUNT(*) AS cnt, MIN(created_at) AS created_at
       FROM qr_inventory
       GROUP BY batch_code
       ORDER BY MIN(id) DESC
       LIMIT 50`
    );

    return jsonOk({ items, summary, batches });
  } catch (err) {
    console.error("Admin inventory GET error:", err);
    return jsonError("Failed to fetch sticker inventory", 500);
  }
}
