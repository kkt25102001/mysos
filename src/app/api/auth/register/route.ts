import crypto from "node:crypto";
import { NextRequest } from "next/server";
import { jsonError, jsonOk } from "@/lib/api-helpers";
import { createSession, hashPassword, setSessionCookie } from "@/lib/auth";
import { execute, getDb, queryOne } from "@/lib/db";
import { buildPublicQrUrl, generateUniqueQrUid, getRequestOrigin } from "@/lib/qr";
import { checkRateLimit, getClientIp, hashIp } from "@/lib/rate-limit";
import { ensureSeeded } from "@/lib/seed";
import { registerSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  try {
    await ensureSeeded();
    const ipHash = hashIp(getClientIp(req));
    const rl = await checkRateLimit("register", ipHash, 10, 60 * 60 * 1000);
    if (!rl.allowed) {
      return jsonError("Too many registration attempts. Please try again later.", 429);
    }

    const body = await req.json().catch(() => null);
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message || "Invalid registration details", 400);
    }

    const data = parsed.data;
    const db = await getDb();

    // Normalize Indian 10-digit mobile numbers so +91/0/10-digit formats match across browsers
    const digitsOnly = data.mobile.replace(/\D/g, "");
    const normalizedMobile = digitsOnly.length >= 10 ? digitsOnly.slice(-10) : data.mobile;
    const mobileVariants = Array.from(
      new Set([data.mobile, normalizedMobile, `+91${normalizedMobile}`, `91${normalizedMobile}`, `0${normalizedMobile}`])
    );
    const mobilePlaceholders = mobileVariants.map(() => "?").join(", ");

    // Check existing mobile or email
    const existingMobile = await queryOne<{ id: number }>(
      db,
      `SELECT id FROM users WHERE mobile IN (${mobilePlaceholders}) LIMIT 1`,
      mobileVariants
    );
    if (existingMobile) {
      return jsonError("An account with this mobile number already exists. Please login.", 409);
    }

    const normalizedEmail = data.email ? data.email.toLowerCase() : null;
    if (normalizedEmail) {
      const existingEmail = await queryOne<{ id: number }>(
        db,
        "SELECT id FROM users WHERE LOWER(email) = ? LIMIT 1",
        [normalizedEmail]
      );
      if (existingEmail) {
        return jsonError("An account with this email address already exists.", 409);
      }
    }

    // Validate plan & contact quota
    const plan = await queryOne<{
      id: number;
      slug: string;
      name: string;
      price_inr: number;
      max_contacts_per_vehicle: number;
    }>(db, "SELECT id, slug, name, price_inr, max_contacts_per_vehicle FROM plans WHERE slug = ? AND is_active = 1", [
      data.plan_slug,
    ]);
    if (!plan) {
      return jsonError("Selected pricing plan is unavailable", 400);
    }

    if (data.contacts.length > plan.max_contacts_per_vehicle) {
      return jsonError(
        `${plan.name} plan allows up to ${plan.max_contacts_per_vehicle} emergency contacts per vehicle. Upgrade to Premium or Family for up to 5 contacts.`,
        400
      );
    }

    // Optional coupon validation
    let appliedCouponCode: string | null = null;
    let discountAmount = 0;
    if (data.coupon_code) {
      const couponCode = data.coupon_code.toUpperCase();
      const coupon = await queryOne<{
        id: number;
        code: string;
        discount_type: "percent" | "flat";
        discount_value: number;
        min_order_amount: number;
        max_uses: number;
        used_count: number;
        is_active: number;
        expires_at: string | null;
      }>(db, "SELECT * FROM coupons WHERE code = ?", [couponCode]);

      if (!coupon || coupon.is_active !== 1) {
        return jsonError("Coupon code is invalid or inactive", 400);
      }
      if (coupon.used_count >= coupon.max_uses) {
        return jsonError("Coupon usage limit exceeded", 400);
      }
      if (coupon.expires_at && coupon.expires_at < new Date().toISOString()) {
        return jsonError("Coupon has expired", 400);
      }
      if (plan.price_inr < coupon.min_order_amount) {
        return jsonError(`Coupon requires minimum order ₹${coupon.min_order_amount}`, 400);
      }

      appliedCouponCode = coupon.code;
      discountAmount =
        coupon.discount_type === "percent"
          ? Math.min(plan.price_inr, Math.round((plan.price_inr * coupon.discount_value) / 100))
          : Math.min(plan.price_inr, coupon.discount_value);
    }

    const totalAmount = Math.max(0, plan.price_inr - discountAmount);
    const passwordHash = await hashPassword(data.password);

    const userRes = await execute(
      db,
      `INSERT INTO users (full_name, mobile, email, password_hash, city, state)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [data.full_name, normalizedMobile, normalizedEmail, passwordHash, data.city, data.state]
    );
    const userId = userRes.last_row_id;
    if (!userId) {
      throw new Error("Failed to create user record");
    }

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

    const vehicleRes = await execute(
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
    const vehicleId = vehicleRes.last_row_id!;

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

    const qrUid = await generateUniqueQrUid(db);
    const qrUrl = buildPublicQrUrl(qrUid, getRequestOrigin(req));
    await execute(
      db,
      `INSERT INTO qr_codes (qr_uid, vehicle_id, user_id, status, qr_url)
       VALUES (?, ?, ?, 'pending', ?)`,
      [qrUid, vehicleId, userId, qrUrl]
    );

    const orderNumber = `SEQ-${new Date().getFullYear()}-${crypto
      .randomBytes(3)
      .toString("hex")
      .toUpperCase()}`;

    const orderRes = await execute(
      db,
      `INSERT INTO orders (
         order_number, user_id, plan_id, coupon_code, subtotal_amount, discount_amount, total_amount,
         payment_method, order_status, shipping_address, shipping_city, shipping_state
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending_payment', ?, ?, ?)`,
      [
        orderNumber,
        userId,
        plan.id,
        appliedCouponCode,
        plan.price_inr,
        discountAmount,
        totalAmount,
        data.payment_method,
        data.shipping_address || null,
        data.city,
        data.state,
      ]
    );
    const orderId = orderRes.last_row_id!;

    const upiRow = await queryOne<{ setting_value: string }>(
      db,
      "SELECT setting_value FROM website_settings WHERE setting_key = 'upi_id'"
    );

    const paymentStatus = data.transaction_ref ? "pending_verification" : "unpaid";
    await execute(
      db,
      `INSERT INTO payments (order_id, user_id, amount, method, payment_status, transaction_ref, upi_id)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        orderId,
        userId,
        totalAmount,
        data.payment_method,
        paymentStatus,
        data.transaction_ref || null,
        data.payment_method === "upi" ? upiRow?.setting_value || null : null,
      ]
    );

    if (appliedCouponCode) {
      await execute(db, "UPDATE coupons SET used_count = used_count + 1 WHERE code = ?", [
        appliedCouponCode,
      ]);
    }

    const session = await createSession("customer", userId);
    await setSessionCookie("customer", session.signedValue);

    return jsonOk(
      {
        success: true,
        order_number: orderNumber,
        qr_uid: qrUid,
        csrf_token: session.csrfToken,
      },
      201
    );
  } catch (err) {
    console.error("Registration error:", err);
    return jsonError("Registration failed. Please check your inputs and try again.", 500);
  }
}
