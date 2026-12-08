import { NextRequest } from "next/server";
import { z } from "zod";
import { jsonError, jsonOk } from "@/lib/api-helpers";
import { hashPassword } from "@/lib/auth";
import { execute, getDb, queryAll, queryOne } from "@/lib/db";
import { checkRateLimit, getClientIp, hashIp } from "@/lib/rate-limit";
import { ensureSeeded } from "@/lib/seed";
import { phoneSchema } from "@/lib/validation";

const schema = z.object({
  identifier: z.string().trim().min(3, "Enter your registered mobile or email"),
  registration_number: z
    .string()
    .trim()
    .min(4, "Enter your vehicle registration number")
    .transform((s) => s.replace(/\s+/g, "").toUpperCase()),
  contact_mobile: phoneSchema,
  new_password: z.string().min(8, "New password must be at least 8 characters").max(100),
});

function getMobileVariants(raw: string): string[] {
  const cleaned = raw.replace(/[\s\-()]/g, "");
  const digits = cleaned.replace(/\D/g, "");
  const variants = new Set<string>([cleaned]);
  if (digits.length >= 10) {
    const last10 = digits.slice(-10);
    variants.add(last10);
    variants.add(`+91${last10}`);
    variants.add(`91${last10}`);
    variants.add(`0${last10}`);
  }
  return Array.from(variants);
}

export async function POST(req: NextRequest) {
  try {
    await ensureSeeded();
    const ipHash = hashIp(getClientIp(req));
    const rl = await checkRateLimit("forgot_password", ipHash, 8, 15 * 60 * 1000);
    if (!rl.allowed) {
      return jsonError("Too many password reset attempts. Please wait 15 minutes.", 429);
    }

    const body = await req.json().catch(() => null);
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message || "Invalid password reset details", 400);
    }

    const db = await getDb();
    const idVariants = getMobileVariants(parsed.data.identifier);
    const placeholders = idVariants.map(() => "?").join(", ");

    const user = await queryOne<{ id: number; is_blocked: number }>(
      db,
      `SELECT id, is_blocked FROM users
       WHERE mobile IN (${placeholders}) OR LOWER(TRIM(email)) = LOWER(?)
       LIMIT 1`,
      [...idVariants, parsed.data.identifier]
    );

    if (!user) {
      return jsonError("Account verification failed. Check your details and try again.", 404);
    }
    if (user.is_blocked === 1) {
      return jsonError("This account is blocked. Please contact support at 9408924916.", 403);
    }

    const vehicles = await queryAll<{ id: number; registration_number: string }>(
      db,
      "SELECT id, registration_number FROM vehicles WHERE user_id = ?",
      [user.id]
    );
    const matchedVehicle = vehicles.find(
      (v) => v.registration_number.replace(/\s+/g, "").toUpperCase() === parsed.data.registration_number
    );
    if (!matchedVehicle) {
      return jsonError("Vehicle registration number does not match this account.", 400);
    }

    const contacts = await queryAll<{ mobile: string }>(
      db,
      "SELECT mobile FROM emergency_contacts WHERE user_id = ?",
      [user.id]
    );
    const enteredContactDigits = parsed.data.contact_mobile.replace(/\D/g, "").slice(-10);
    const contactMatched = contacts.some(
      (c) => c.mobile.replace(/\D/g, "").slice(-10) === enteredContactDigits
    );
    if (!contactMatched) {
      return jsonError("Emergency contact number does not match this account.", 400);
    }

    const newHash = await hashPassword(parsed.data.new_password);
    await execute(
      db,
      "UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?",
      [newHash, user.id]
    );
    await execute(
      db,
      "DELETE FROM sessions WHERE subject_type = 'customer' AND subject_id = ?",
      [user.id]
    );

    return jsonOk({
      success: true,
      message: "Password reset successfully! You can now log in with your new password.",
    });
  } catch (err) {
    console.error("Forgot password error:", err);
    return jsonError("Failed to reset password", 500);
  }
}
