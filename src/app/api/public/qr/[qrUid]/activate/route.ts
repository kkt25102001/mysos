import crypto from "node:crypto";
import { NextRequest } from "next/server";
import { z } from "zod";
import { jsonError, jsonOk } from "@/lib/api-helpers";
import { createSession, getCustomerSession, hashPassword, setSessionCookie, verifyPassword } from "@/lib/auth";
import { execute, getDb, queryOne } from "@/lib/db";
import { verifyActivationToken } from "@/lib/qr";
import { checkRateLimit, getClientIp, hashIp } from "@/lib/rate-limit";
import { ensureSeeded } from "@/lib/seed";
import {
  emergencyContactInputSchema,
  phoneSchema,
  visibilitySettingsSchema,
} from "@/lib/validation";

const baseActivationSchema = z.object({
  activation_token: z.string().min(10),
  mode: z.enum(["new", "existing"]).default("new"),
  // New customer fields (required when mode === 'new')
  full_name: z.string().trim().max(100).optional(),
  mobile: phoneSchema.optional(),
  email: z.string().trim().email().optional().or(z.literal("")),
  password: z.string().max(100).optional(),
  city: z.string().trim().max(80).optional(),
  state: z.string().trim().max(80).optional(),
  // Existing customer login fields (if mode === 'existing' and not already logged in)
  login_identifier: z.string().trim().optional(),
  login_password: z.string().optional(),
  // Vehicle & contacts
  owner_name: z.string().trim().min(2, "Vehicle owner name is required").max(100),
  registration_number: z
    .string()
    .trim()
    .min(4, "Vehicle registration number is required")
    .max(25)
    .transform((s) => s.toUpperCase()),
  model: z.string().trim().min(2, "Vehicle model is required").max(80),
  vehicle_type: z.string().trim().min(2).max(40),
  blood_group: z.string().trim().max(10).optional().or(z.literal("")),
  emergency_instructions: z.string().trim().max(300).optional().or(z.literal("")),
  contacts: z.array(emergencyContactInputSchema).min(1).max(2),
  visibility: visibilitySettingsSchema.optional(),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ qrUid: string }> }
) {
  try {
    await ensureSeeded();
    const { qrUid } = await context.params;
    const ipHash = hashIp(getClientIp(req));
    const rl = await checkRateLimit("sticker_activate", `${ipHash}:${qrUid}`, 10, 15 * 60 * 1000);
    if (!rl.allowed) {
      return jsonError("Too many activation attempts. Please try again shortly.", 429);
    }

    const body = await req.json().catch(() => null);
    const parsed = baseActivationSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message || "Invalid activation form data", 400);
    }

    const data = parsed.data;
    if (!verifyActivationToken(data.activation_token, qrUid)) {
      return jsonError("PIN verification expired or invalid. Please re-enter your scratch-off PIN.", 401);
    }

    const db = await getDb();

    // Check sticker eligibility before creating user/vehicle
    const sticker = await queryOne<{
      id: number;
      qr_uid: string;
      qr_url: string;
      status: string;
      assigned_order_id: number | null;
    }>(db, "SELECT id, qr_uid, qr_url, status, assigned_order_id FROM qr_inventory WHERE qr_uid = ?", [
      qrUid,
    ]);

    if (!sticker) return jsonError("QR sticker not found", 404);
    if (!["available", "reserved", "sold"].includes(sticker.status)) {
      return jsonError("This QR sticker is already activated or unavailable.", 409);
    }

    // Also confirm qr_codes doesn't already have this UID
    const existingQrCode = await queryOne<{ id: number }>(
      db,
      "SELECT id FROM qr_codes WHERE qr_uid = ?",
      [qrUid]
    );
    if (existingQrCode) {
      return jsonError("Duplicate QR activation prevented: QR already connected.", 409);
    }

    let userId: number | null = null;

    if (data.mode === "existing") {
      const existingSession = await getCustomerSession();
      if (existingSession) {
        userId = existingSession.user.id;
      } else {
        if (!data.login_identifier || !data.login_password) {
          return jsonError("Enter your existing mobile/email and password.", 400);
        }
        const cleaned = data.login_identifier.replace(/[\s\-()]/g, "");
        const userRow = await queryOne<{
          id: number;
          password_hash: string;
          is_blocked: number;
        }>(
          db,
          "SELECT id, password_hash, is_blocked FROM users WHERE mobile = ? OR LOWER(email) = LOWER(?) LIMIT 1",
          [cleaned, data.login_identifier]
        );
        if (!userRow || userRow.is_blocked === 1) {
          return jsonError("Account not found or blocked.", 401);
        }
        const ok = await verifyPassword(data.login_password, userRow.password_hash);
        if (!ok) return jsonError("Invalid account password.", 401);
        userId = userRow.id;
      }
    } else {
      if (!data.full_name || data.full_name.length < 2) {
        return jsonError("Full name is required.", 400);
      }
      if (!data.mobile) {
        return jsonError("Valid mobile number is required.", 400);
      }
      if (!data.password || data.password.length < 8) {
        return jsonError("Password must be at least 8 characters.", 400);
      }
      if (!data.city || !data.state) {
        return jsonError("City and state are required.", 400);
      }

      const existingMobile = await queryOne<{ id: number }>(
        db,
        "SELECT id FROM users WHERE mobile = ?",
        [data.mobile]
      );
      if (existingMobile) {
        return jsonError(
          "An account with this mobile number already exists. Switch to 'Link to Existing Account' above.",
          409
        );
      }

      const normalizedEmail = data.email ? data.email.toLowerCase() : null;
      if (normalizedEmail) {
        const existingEmail = await queryOne<{ id: number }>(
          db,
          "SELECT id FROM users WHERE LOWER(email) = ?",
          [normalizedEmail]
        );
        if (existingEmail) {
          return jsonError("An account with this email already exists.", 409);
        }
      }

      const passwordHash = await hashPassword(data.password);
      const uRes = await execute(
        db,
        `INSERT INTO users (full_name, mobile, email, password_hash, city, state)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [data.full_name, data.mobile, normalizedEmail, passwordHash, data.city, data.state]
      );
      userId = uRes.last_row_id!;

      const vis = data.visibility ?? {
        show_owner_name: true,
        show_vehicle_number: true,
        show_phone_numbers: true,
        mask_phone_digits: false,
        show_whatsapp_buttons: true,
        show_blood_group: true,
        show_city_state: true,
      };

      await execute(
        db,
        `INSERT INTO customer_settings (
           user_id, show_owner_name, show_vehicle_number, show_phone_numbers,
           mask_phone_digits, show_whatsapp_buttons, show_blood_group, show_city_state
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          userId,
          vis.show_owner_name ? 1 : 0,
          vis.show_vehicle_number ? 1 : 0,
          vis.show_phone_numbers ? 1 : 0,
          vis.mask_phone_digits ? 1 : 0,
          vis.show_whatsapp_buttons ? 1 : 0,
          vis.show_blood_group ? 1 : 0,
          vis.show_city_state ? 1 : 0,
        ]
      );

      // Give pre-printed sticker purchaser a verified entitlement record on the active AlertRide ₹349 plan
      if (!sticker.assigned_order_id) {
        const activePlan = await queryOne<{ id: number; price_inr: number }>(
          db,
          "SELECT id, price_inr FROM plans WHERE is_active = 1 ORDER BY price_inr ASC LIMIT 1"
        );
        if (activePlan) {
          const orderNum = `SEQ-STK-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
          const oRes = await execute(
            db,
            `INSERT INTO orders (
               order_number, user_id, plan_id, subtotal_amount, discount_amount, total_amount,
               payment_method, order_status, shipping_city, shipping_state, admin_notes
             ) VALUES (?, ?, ?, ?, 0, ?, 'cash', 'delivered', ?, ?, 'Activated via pre-printed physical sticker')`,
            [orderNum, userId, activePlan.id, activePlan.price_inr, activePlan.price_inr, data.city, data.state]
          );
          await execute(
            db,
            `INSERT INTO payments (order_id, user_id, amount, method, payment_status, transaction_ref, verified_at)
             VALUES (?, ?, ?, 'cash', 'paid', ?, datetime('now'))`,
            [oRes.last_row_id!, userId, activePlan.price_inr, `STICKER-${qrUid}`]
          );
        }
      }
    }

    // Create vehicle & emergency contacts
    const vRes = await execute(
      db,
      `INSERT INTO vehicles (user_id, owner_name, registration_number, model, vehicle_type, blood_group, emergency_instructions)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        data.owner_name,
        data.registration_number,
        data.model,
        data.vehicle_type,
        data.blood_group || null,
        data.emergency_instructions || null,
      ]
    );
    const vehicleId = vRes.last_row_id!;

    for (const c of data.contacts) {
      await execute(
        db,
        `INSERT INTO emergency_contacts (vehicle_id, user_id, name, relationship, mobile, priority, whatsapp_enabled)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          vehicleId,
          userId,
          c.name,
          c.relationship,
          c.mobile,
          c.priority,
          c.whatsapp_enabled === false ? 0 : 1,
        ]
      );
    }

    // Atomic claim on qr_inventory so duplicate PIN/QR activation is strictly prevented
    const claimRes = await execute(
      db,
      `UPDATE qr_inventory
       SET status = 'activated', user_id = ?, vehicle_id = ?, activated_at = datetime('now'),
           updated_at = datetime('now')
       WHERE id = ? AND status IN ('available', 'reserved', 'sold')`,
      [userId, vehicleId, sticker.id]
    );

    if (!claimRes.changes || claimRes.changes !== 1) {
      // Rollback newly created vehicle if concurrent activation won the race
      await execute(db, "DELETE FROM vehicles WHERE id = ?", [vehicleId]);
      return jsonError("This QR sticker was just activated by another request.", 409);
    }

    // Connect permanent QR ID & URL in qr_codes as active
    await execute(
      db,
      `INSERT INTO qr_codes (qr_uid, vehicle_id, user_id, status, qr_url, activated_at)
       VALUES (?, ?, ?, 'active', ?, datetime('now'))`,
      [sticker.qr_uid, vehicleId, userId, sticker.qr_url]
    );

    const session = await createSession("customer", userId);
    await setSessionCookie("customer", session.signedValue);

    return jsonOk({
      success: true,
      qr_uid: sticker.qr_uid,
      qr_url: sticker.qr_url,
    });
  } catch (err) {
    console.error("Sticker activation error:", err);
    return jsonError("Failed to activate QR sticker", 500);
  }
}
