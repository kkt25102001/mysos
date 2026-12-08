import { NextRequest } from "next/server";
import { jsonError, jsonOk } from "@/lib/api-helpers";
import { maskPhoneNumber, parseDeviceType } from "@/lib/constants";
import { execute, getDb, queryAll, queryOne } from "@/lib/db";
import { checkRateLimit, getClientIp, hashIp } from "@/lib/rate-limit";
import { ensureSeeded } from "@/lib/seed";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ qrUid: string }> }
) {
  try {
    await ensureSeeded();
    const { qrUid } = await context.params;
    const ipHash = hashIp(getClientIp(req));
    const rl = await checkRateLimit("public_qr_api", ipHash, 60, 60 * 1000);
    if (!rl.allowed) {
      return jsonError("Rate limit exceeded. Please wait a moment.", 429);
    }

    const db = await getDb();
    const row = await queryOne<{
      qr_code_id: number;
      qr_uid: string;
      status: string;
      vehicle_id: number;
      owner_name: string;
      registration_number: string;
      model: string;
      vehicle_type: string;
      blood_group: string | null;
      emergency_instructions: string | null;
      city: string;
      state: string;
      is_blocked: number;
      show_owner_name: number;
      show_vehicle_number: number;
      show_phone_numbers: number;
      mask_phone_digits: number;
      show_whatsapp_buttons: number;
      show_blood_group: number;
      show_city_state: number;
    }>(
      db,
      `SELECT qr.id AS qr_code_id, qr.qr_uid, qr.status, qr.vehicle_id,
              v.owner_name, v.registration_number, v.model, v.vehicle_type,
              v.blood_group, v.emergency_instructions,
              u.city, u.state, u.is_blocked,
              cs.show_owner_name, cs.show_vehicle_number, cs.show_phone_numbers,
              cs.mask_phone_digits, cs.show_whatsapp_buttons, cs.show_blood_group, cs.show_city_state
       FROM qr_codes qr
       JOIN vehicles v ON v.id = qr.vehicle_id
       JOIN users u ON u.id = qr.user_id
       JOIN customer_settings cs ON cs.user_id = u.id
       WHERE qr.qr_uid = ?
       LIMIT 1`,
      [qrUid]
    );

    if (!row) {
      const inv = await queryOne<{ serial_number: string; qr_uid: string; status: string }>(
        db,
        "SELECT serial_number, qr_uid, status FROM qr_inventory WHERE qr_uid = ? LIMIT 1",
        [qrUid]
      );
      if (inv) {
        return jsonOk({
          qr_uid: inv.qr_uid,
          serial_number: inv.serial_number,
          status: inv.status,
          needs_activation: ["available", "reserved", "sold"].includes(inv.status),
          active: false,
        });
      }
      return jsonError("QR profile not found", 404);
    }
    if (row.is_blocked === 1 || row.status !== "active") {
      return jsonOk({
        qr_uid: row.qr_uid,
        status: row.is_blocked === 1 ? "inactive" : row.status,
        active: false,
      });
    }

    const { deviceType, summary } = parseDeviceType(req.headers.get("user-agent"));
    await execute(
      db,
      `INSERT INTO scan_logs (qr_code_id, qr_uid, vehicle_id, device_type, user_agent_summary, ip_hash)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [row.qr_code_id, row.qr_uid, row.vehicle_id, deviceType, summary, ipHash]
    );

    const contacts = await queryAll<{
      name: string;
      relationship: string;
      mobile: string;
      priority: number;
      whatsapp_enabled: number;
    }>(
      db,
      `SELECT name, relationship, mobile, priority, whatsapp_enabled
       FROM emergency_contacts
       WHERE vehicle_id = ?
       ORDER BY priority ASC, id ASC`,
      [row.vehicle_id]
    );

    return jsonOk({
      qr_uid: row.qr_uid,
      status: "active",
      active: true,
      owner_name: row.show_owner_name ? row.owner_name : null,
      vehicle_model: row.model,
      vehicle_type: row.vehicle_type,
      registration_number: row.show_vehicle_number ? row.registration_number : null,
      city: row.show_city_state ? row.city : null,
      state: row.show_city_state ? row.state : null,
      blood_group: row.show_blood_group ? row.blood_group : null,
      emergency_instructions: row.emergency_instructions,
      contacts: contacts.map((c) => ({
        name: c.name,
        relationship: c.relationship,
        priority: c.priority,
        call_number: row.show_phone_numbers ? c.mobile : null,
        display_number: !row.show_phone_numbers
          ? "Hidden by owner"
          : row.mask_phone_digits
          ? maskPhoneNumber(c.mobile)
          : c.mobile,
        whatsapp_enabled:
          row.show_phone_numbers === 1 &&
          row.show_whatsapp_buttons === 1 &&
          c.whatsapp_enabled === 1,
      })),
    });
  } catch (err) {
    console.error("Public QR API error:", err);
    return jsonError("Failed to fetch emergency profile", 500);
  }
}
