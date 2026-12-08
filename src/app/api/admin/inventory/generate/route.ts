import crypto from "node:crypto";
import { NextRequest } from "next/server";
import { z } from "zod";
import { assertCsrf, jsonError, jsonOk } from "@/lib/api-helpers";
import { getAdminSession } from "@/lib/auth";
import { getDb, queryOne } from "@/lib/db";
import {
  buildPublicQrUrl,
  generateActivationPin,
  generateUniqueQrUid,
  getRequestOrigin,
  hashActivationPin,
} from "@/lib/qr";

const schema = z.object({
  quantity: z.coerce.number().int().min(1).max(250),
  batch_code: z.string().trim().max(50).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const session = await getAdminSession();
    if (!session) return jsonError("Unauthorized", 401);
    const csrfErr = assertCsrf(req, session.csrfToken);
    if (csrfErr) return csrfErr;

    const body = await req.json().catch(() => null);
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return jsonError("Quantity must be between 1 and 250 per chunk", 400);
    }

    const db = await getDb();
    const batchCode =
      parsed.data.batch_code?.trim() ||
      `BATCH-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${crypto
        .randomBytes(2)
        .toString("hex")
        .toUpperCase()}`;

    const maxRow = await queryOne<{ max_id: number | null }>(
      db,
      "SELECT MAX(id) AS max_id FROM qr_inventory"
    );
    let nextSeq = (maxRow?.max_id ?? 0) + 1;

    const generated: Array<{
      serial_number: string;
      qr_uid: string;
      qr_url: string;
      activation_pin: string;
      batch_code: string;
    }> = [];

    const statements = [];
    for (let i = 0; i < parsed.data.quantity; i++) {
      const serialNumber = `SEQ-STK-${String(nextSeq++).padStart(6, "0")}`;
      const qrUid = await generateUniqueQrUid(db);
      const qrUrl = buildPublicQrUrl(qrUid, getRequestOrigin(req));
      const pin = generateActivationPin();
      const pinHash = await hashActivationPin(pin);

      generated.push({
        serial_number: serialNumber,
        qr_uid: qrUid,
        qr_url: qrUrl,
        activation_pin: pin,
        batch_code: batchCode,
      });

      statements.push(
        db
          .prepare(
            `INSERT INTO qr_inventory (serial_number, qr_uid, qr_url, pin_hash, batch_code, status)
             VALUES (?, ?, ?, ?, ?, 'available')`
          )
          .bind(serialNumber, qrUid, qrUrl, pinHash, batchCode)
      );
    }

    await db.batch(statements);

    return jsonOk(
      {
        success: true,
        batch_code: batchCode,
        count: generated.length,
        stickers: generated,
      },
      201
    );
  } catch (err) {
    console.error("Bulk generate inventory error:", err);
    return jsonError("Failed to generate sticker batch", 500);
  }
}
