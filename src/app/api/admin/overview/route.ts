import { jsonError, jsonOk } from "@/lib/api-helpers";
import { getAdminSession } from "@/lib/auth";
import { getDb, queryAll, queryOne } from "@/lib/db";

export async function GET() {
  try {
    const session = await getAdminSession();
    if (!session) return jsonError("Unauthorized", 401);

    const db = await getDb();

    const [
      customersRow,
      vehiclesRow,
      qrsRow,
      activeQrsRow,
      inactiveQrsRow,
      ordersRow,
      pendingOrdersRow,
      confirmedOrdersRow,
      revenueRow,
    ] = await Promise.all([
      queryOne<{ cnt: number }>(db, "SELECT COUNT(*) AS cnt FROM users"),
      queryOne<{ cnt: number }>(db, "SELECT COUNT(*) AS cnt FROM vehicles"),
      queryOne<{ cnt: number }>(db, "SELECT COUNT(*) AS cnt FROM qr_codes"),
      queryOne<{ cnt: number }>(db, "SELECT COUNT(*) AS cnt FROM qr_codes WHERE status = 'active'"),
      queryOne<{ cnt: number }>(
        db,
        "SELECT COUNT(*) AS cnt FROM qr_codes WHERE status IN ('inactive', 'pending')"
      ),
      queryOne<{ cnt: number }>(db, "SELECT COUNT(*) AS cnt FROM orders"),
      queryOne<{ cnt: number }>(
        db,
        "SELECT COUNT(*) AS cnt FROM orders WHERE order_status IN ('new', 'pending_payment')"
      ),
      queryOne<{ cnt: number }>(
        db,
        "SELECT COUNT(*) AS cnt FROM orders WHERE order_status IN ('payment_verified', 'processing', 'dispatched', 'delivered')"
      ),
      queryOne<{ total: number }>(
        db,
        `SELECT COALESCE(SUM(p.amount), 0) AS total
         FROM payments p
         JOIN orders o ON o.id = p.order_id
         WHERE p.payment_status = 'paid' AND o.order_status != 'cancelled'`
      ),
    ]);

    const scanLogs = await queryAll(
      db,
      `SELECT s.id, s.qr_uid, s.scanned_at, s.device_type, s.user_agent_summary,
              v.registration_number, v.model, u.full_name AS customer_name, u.city
       FROM scan_logs s
       JOIN vehicles v ON v.id = s.vehicle_id
       JOIN users u ON u.id = v.user_id
       ORDER BY s.id DESC
       LIMIT 100`
    );

    const qrReports = await queryAll(
      db,
      "SELECT * FROM qr_reports ORDER BY CASE WHEN status = 'open' THEN 0 ELSE 1 END ASC, id DESC LIMIT 50"
    );

    const contactMessages = await queryAll(
      db,
      "SELECT * FROM contact_messages ORDER BY id DESC LIMIT 50"
    );

    return jsonOk({
      admin: session.admin,
      csrf_token: session.csrfToken,
      analytics: {
        total_customers: customersRow?.cnt ?? 0,
        total_vehicles: vehiclesRow?.cnt ?? 0,
        total_qr_codes: qrsRow?.cnt ?? 0,
        active_qr_codes: activeQrsRow?.cnt ?? 0,
        inactive_qr_codes: inactiveQrsRow?.cnt ?? 0,
        total_orders: ordersRow?.cnt ?? 0,
        pending_orders: pendingOrdersRow?.cnt ?? 0,
        confirmed_orders: confirmedOrdersRow?.cnt ?? 0,
        total_revenue: revenueRow?.total ?? 0,
      },
      scanLogs,
      qrReports,
      contactMessages,
    });
  } catch (err) {
    console.error("Admin overview error:", err);
    return jsonError("Failed to load admin overview", 500);
  }
}
