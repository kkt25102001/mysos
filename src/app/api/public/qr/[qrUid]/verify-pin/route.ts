import { NextRequest } from "next/server";
import { z } from "zod";
import { jsonError, jsonOk } from "@/lib/api-helpers";
import { getDb, queryOne } from "@/lib/db";
import { createActivationToken, verifyActivationPin } from "@/lib/qr";
import { checkRateLimit, getClientIp, hashIp } from "@/lib/rate-limit";
import { ensureSeeded } from "@/lib/seed";

const schema = z.object({
  pin: z.string().trim().min(4, "Enter your scratch-off activation PIN").max(20),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ qrUid: string }> }
) {
  try {
    await ensureSeeded();
    const { qrUid } = await context.params;
    const ipHash = hashIp(getClientIp(req));
    const rl = await checkRateLimit("pin_verify", `${ipHash}:${qrUid}`, 10, 15 * 60 * 1000);
    if (!rl.allowed) {
      return jsonError("Too many incorrect PIN attempts. Please wait 15 minutes.", 429);
    }

    const body = await req.json().catch(() => null);
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message || "Invalid PIN format", 400);
    }

    const db = await getDb();
    const sticker = await queryOne<{
      id: number;
      serial_number: string;
      qr_uid: string;
      pin_hash: string;
      status: string;
    }>(db, "SELECT id, serial_number, qr_uid, pin_hash, status FROM qr_inventory WHERE qr_uid = ?", [
      qrUid,
    ]);

    if (!sticker) {
      return jsonError("Sticker not found in inventory", 404);
    }

    if (sticker.status === "activated") {
      return jsonError("This QR sticker has already been activated and cannot be reused.", 409);
    }

    if (sticker.status === "blocked" || sticker.status === "damaged") {
      return jsonError("This QR sticker has been blocked or marked damaged.", 403);
    }

    const valid = await verifyActivationPin(parsed.data.pin, sticker.pin_hash);
    if (!valid) {
      return jsonError("Incorrect activation PIN. Check your scratch-off label and try again.", 401);
    }

    const activationToken = createActivationToken(sticker.qr_uid);
    return jsonOk({
      verified: true,
      serial_number: sticker.serial_number,
      qr_uid: sticker.qr_uid,
      activation_token: activationToken,
    });
  } catch (err) {
    console.error("Verify PIN error:", err);
    return jsonError("Failed to verify activation PIN", 500);
  }
}
