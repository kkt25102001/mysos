import { jsonError, jsonOk } from "@/lib/api-helpers";
import { getAdminSession } from "@/lib/auth";
import { getDb, queryAll } from "@/lib/db";

export async function GET() {
  try {
    const session = await getAdminSession();
    if (!session) return jsonError("Unauthorized", 401);

    const db = await getDb();
    const orders = await queryAll(
      db,
      `SELECT o.*, u.full_name AS customer_name, u.mobile AS customer_mobile, u.city AS customer_city,
              pl.name AS plan_name, pl.slug AS plan_slug,
              p.payment_status, p.transaction_ref, p.upi_id, p.verified_at
       FROM orders o
       JOIN users u ON u.id = o.user_id
       JOIN plans pl ON pl.id = o.plan_id
       LEFT JOIN payments p ON p.order_id = o.id
       ORDER BY o.id DESC
       LIMIT 200`
    );

    return jsonOk({ orders });
  } catch (err) {
    console.error("Admin orders error:", err);
    return jsonError("Failed to fetch orders", 500);
  }
}
