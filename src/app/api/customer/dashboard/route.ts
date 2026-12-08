import { NextRequest } from "next/server";
import { jsonError, jsonOk } from "@/lib/api-helpers";
import { getCustomerSession } from "@/lib/auth";
import { getCustomerEntitlement } from "@/lib/customer-helpers";
import { getDb, queryAll, queryOne } from "@/lib/db";
import { buildPublicQrUrl, generateQrDataUrl, generateQrSvg, getRequestOrigin } from "@/lib/qr";

export async function GET(req: NextRequest) {
  try {
    const session = await getCustomerSession();
    if (!session) {
      return jsonError("Unauthorized", 401);
    }

    const db = await getDb();
    const userId = session.user.id;
    const entitlement = await getCustomerEntitlement(db, userId);

    const settings = await queryOne<{
      show_owner_name: number;
      show_vehicle_number: number;
      show_phone_numbers: number;
      mask_phone_digits: number;
      show_whatsapp_buttons: number;
      show_blood_group: number;
      show_city_state: number;
    }>(db, "SELECT * FROM customer_settings WHERE user_id = ?", [userId]);

    const vehicles = await queryAll<{
      id: number;
      owner_name: string;
      registration_number: string;
      model: string;
      vehicle_type: string;
      blood_group: string | null;
      emergency_instructions: string | null;
      created_at: string;
    }>(db, "SELECT * FROM vehicles WHERE user_id = ? ORDER BY id ASC", [userId]);

    const contacts = await queryAll<{
      id: number;
      vehicle_id: number;
      name: string;
      relationship: string;
      mobile: string;
      priority: number;
      whatsapp_enabled: number;
    }>(
      db,
      "SELECT id, vehicle_id, name, relationship, mobile, priority, whatsapp_enabled FROM emergency_contacts WHERE user_id = ? ORDER BY priority ASC, id ASC",
      [userId]
    );

    const qrCodes = await queryAll<{
      id: number;
      qr_uid: string;
      vehicle_id: number;
      status: string;
      qr_url: string;
      activated_at: string | null;
      deactivated_at: string | null;
      regenerated_count: number;
      created_at: string;
    }>(db, "SELECT * FROM qr_codes WHERE user_id = ? ORDER BY id ASC", [userId]);

    const enrichedVehicles = await Promise.all(
      vehicles.map(async (v) => {
        const qr = qrCodes.find((q) => q.vehicle_id === v.id) || null;
        const isUnlocked = Boolean(entitlement?.isPaymentVerified) && qr?.status === "active";
        let qrSvg = "";
        let qrDataUrl = "";
        let effectiveUrl = "";
        if (qr && isUnlocked) {
          effectiveUrl = buildPublicQrUrl(qr.qr_uid, getRequestOrigin(req));
          qrSvg = await generateQrSvg(effectiveUrl);
          qrDataUrl = await generateQrDataUrl(effectiveUrl);
        }
        return {
          ...v,
          contacts: contacts.filter((c) => c.vehicle_id === v.id),
          qr: qr
            ? {
                id: qr.id,
                qr_uid: isUnlocked ? qr.qr_uid : null,
                vehicle_id: qr.vehicle_id,
                status: qr.status,
                activated_at: qr.activated_at,
                qr_url: effectiveUrl,
                qr_svg: qrSvg,
                qr_data_url: qrDataUrl,
              }
            : null,
        };
      })
    );

    const orders = await queryAll<{
      id: number;
      order_number: string;
      plan_name: string;
      plan_slug: string;
      coupon_code: string | null;
      subtotal_amount: number;
      discount_amount: number;
      total_amount: number;
      payment_method: string;
      order_status: string;
      created_at: string;
      payment_status: string;
      transaction_ref: string | null;
      upi_id: string | null;
    }>(
      db,
      `SELECT o.id, o.order_number, pl.name AS plan_name, pl.slug AS plan_slug,
              o.coupon_code, o.subtotal_amount, o.discount_amount, o.total_amount,
              o.payment_method, o.order_status, o.created_at,
              p.payment_status, p.transaction_ref, p.upi_id
       FROM orders o
       JOIN plans pl ON pl.id = o.plan_id
       LEFT JOIN payments p ON p.order_id = o.id
       WHERE o.user_id = ?
       ORDER BY o.id DESC`,
      [userId]
    );

    const scanLogs = await queryAll<{
      id: number;
      qr_uid: string;
      vehicle_id: number;
      registration_number: string;
      model: string;
      scanned_at: string;
      device_type: string;
      user_agent_summary: string;
    }>(
      db,
      `SELECT s.id, s.qr_uid, s.vehicle_id, v.registration_number, v.model,
              s.scanned_at, s.device_type, s.user_agent_summary
       FROM scan_logs s
       JOIN vehicles v ON v.id = s.vehicle_id
       WHERE v.user_id = ?
       ORDER BY s.id DESC
       LIMIT 50`,
      [userId]
    );

    const allPlans = await queryAll<{
      id: number;
      slug: string;
      name: string;
      price_inr: number;
      max_vehicles: number;
      max_contacts_per_vehicle: number;
      sticker_count: number;
    }>(db, "SELECT id, slug, name, price_inr, max_vehicles, max_contacts_per_vehicle, sticker_count FROM plans WHERE is_active = 1 ORDER BY price_inr ASC");

    const upiRows = await queryAll<{ setting_key: string; setting_value: string }>(
      db,
      "SELECT setting_key, setting_value FROM website_settings WHERE setting_key IN ('upi_id', 'upi_payee_name')"
    );
    const paymentConfig: Record<string, string> = {};
    for (const r of upiRows) paymentConfig[r.setting_key] = r.setting_value;

    return jsonOk({
      user: session.user,
      csrf_token: session.csrfToken,
      entitlement,
      settings,
      vehicles: enrichedVehicles,
      orders,
      scanLogs,
      availablePlans: allPlans,
      paymentConfig,
    });
  } catch (err) {
    console.error("Customer dashboard GET error:", err);
    return jsonError("Failed to load dashboard", 500);
  }
}
