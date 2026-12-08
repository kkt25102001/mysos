import { NextRequest } from "next/server";
import { jsonError, jsonOk } from "@/lib/api-helpers";
import { createSession, setSessionCookie, verifyPassword } from "@/lib/auth";
import { getDb, queryOne } from "@/lib/db";
import { checkRateLimit, getClientIp, hashIp } from "@/lib/rate-limit";
import { ensureSeeded } from "@/lib/seed";
import { customerLoginSchema } from "@/lib/validation";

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
    const rl = await checkRateLimit("customer_login", ipHash, 20, 15 * 60 * 1000);
    if (!rl.allowed) {
      return jsonError("Too many login attempts. Please wait 15 minutes and try again.", 429);
    }

    const body = await req.json().catch(() => null);
    const parsed = customerLoginSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message || "Invalid credentials", 400);
    }

    const identifier = parsed.data.identifier.trim();
    const mobileVariants = getMobileVariants(identifier);
    const placeholders = mobileVariants.map(() => "?").join(", ");
    const db = await getDb();

    const user = await queryOne<{
      id: number;
      full_name: string;
      mobile: string;
      email: string | null;
      password_hash: string;
      is_blocked: number;
    }>(
      db,
      `SELECT id, full_name, mobile, email, password_hash, is_blocked
       FROM users
       WHERE mobile IN (${placeholders}) OR LOWER(TRIM(email)) = LOWER(?)
       LIMIT 1`,
      [...mobileVariants, identifier]
    );

    if (!user) {
      return jsonError("Invalid mobile/email or password", 401);
    }

    if (user.is_blocked === 1) {
      return jsonError("Your account has been suspended. Please contact support.", 403);
    }

    const valid = await verifyPassword(parsed.data.password, user.password_hash);
    if (!valid) {
      return jsonError("Invalid mobile/email or password", 401);
    }

    const session = await createSession("customer", user.id);
    await setSessionCookie("customer", session.signedValue);

    return jsonOk({
      success: true,
      user: {
        id: user.id,
        full_name: user.full_name,
        mobile: user.mobile,
        email: user.email,
      },
      csrf_token: session.csrfToken,
    });
  } catch (err) {
    console.error("Customer login error:", err);
    return jsonError("Login failed", 500);
  }
}
