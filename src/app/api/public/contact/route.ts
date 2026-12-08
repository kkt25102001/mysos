import { NextRequest } from "next/server";
import { jsonError, jsonOk } from "@/lib/api-helpers";
import { execute, getDb } from "@/lib/db";
import { checkRateLimit, getClientIp, hashIp } from "@/lib/rate-limit";
import { ensureSeeded } from "@/lib/seed";
import { contactFormSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  try {
    await ensureSeeded();
    const ipHash = hashIp(getClientIp(req));
    const rl = await checkRateLimit("contact", ipHash, 10, 60 * 60 * 1000);
    if (!rl.allowed) {
      return jsonError("Too many messages submitted. Please try again later.", 429);
    }

    const body = await req.json().catch(() => null);
    const parsed = contactFormSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message || "Invalid contact form input", 400);
    }

    const db = await getDb();
    await execute(
      db,
      `INSERT INTO contact_messages (name, email, mobile, subject, message)
       VALUES (?, ?, ?, ?, ?)`,
      [
        parsed.data.name,
        parsed.data.email,
        parsed.data.mobile || null,
        parsed.data.subject,
        parsed.data.message,
      ]
    );

    return jsonOk({ success: true, message: "Thank you! Your inquiry has been received." }, 201);
  } catch (err) {
    console.error("Contact submit error:", err);
    return jsonError("Failed to submit message", 500);
  }
}
