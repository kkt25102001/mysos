import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { NextRequest } from "next/server";
import QRCode from "qrcode";
import { DbInterface, queryOne } from "./db";

const ALPHANUMERIC = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

function getSecret(): string {
  return process.env.AUTH_SECRET || "dev-only-change-in-production-smart-emergency-qr-secret";
}

/**
 * Generates a non-sequential, unique public QR ID like "KT48291A".
 * Checks both qr_codes and qr_inventory to guarantee global uniqueness.
 */
export async function generateUniqueQrUid(db: DbInterface): Promise<string> {
  for (let attempt = 0; attempt < 25; attempt++) {
    const bytes = crypto.randomBytes(6);
    let suffix = "";
    for (let i = 0; i < 6; i++) {
      suffix += ALPHANUMERIC[bytes[i] % ALPHANUMERIC.length];
    }
    const candidate = `KT${suffix}`;
    const [existingCode, existingInv] = await Promise.all([
      queryOne<{ id: number }>(db, "SELECT id FROM qr_codes WHERE qr_uid = ? LIMIT 1", [candidate]),
      queryOne<{ id: number }>(db, "SELECT id FROM qr_inventory WHERE qr_uid = ? LIMIT 1", [
        candidate,
      ]),
    ]);
    if (!existingCode && !existingInv) {
      return candidate;
    }
  }
  throw new Error("Failed to allocate unique QR UID");
}

/**
 * Generates an 8-character random scratch-off activation PIN.
 */
export function generateActivationPin(): string {
  const bytes = crypto.randomBytes(8);
  let pin = "";
  for (let i = 0; i < 8; i++) {
    pin += ALPHANUMERIC[bytes[i] % ALPHANUMERIC.length];
  }
  return pin;
}

export async function hashActivationPin(pin: string): Promise<string> {
  return bcrypt.hash(pin.trim().toUpperCase(), 6);
}

export async function verifyActivationPin(pin: string, pinHash: string): Promise<boolean> {
  return bcrypt.compare(pin.trim().toUpperCase(), pinHash);
}

export function createActivationToken(qrUid: string): string {
  const expiresAt = Date.now() + 30 * 60 * 1000; // 30 minutes
  const payload = `${qrUid}:${expiresAt}`;
  const sig = crypto.createHmac("sha256", getSecret()).update(payload).digest("hex");
  return `${payload}:${sig}`;
}

export function verifyActivationToken(token: string, expectedQrUid: string): boolean {
  const parts = token.split(":");
  if (parts.length !== 3) return false;
  const [qrUid, expStr, sig] = parts;
  if (qrUid !== expectedQrUid) return false;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp < Date.now()) return false;
  const expectedSig = crypto
    .createHmac("sha256", getSecret())
    .update(`${qrUid}:${expStr}`)
    .digest("hex");
  const a = Buffer.from(sig, "utf8");
  const b = Buffer.from(expectedSig, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function getRequestOrigin(req: NextRequest): string {
  const forwardedHost = req.headers.get("x-forwarded-host") || req.headers.get("host");
  const forwardedProto =
    req.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() ||
    req.nextUrl.protocol.replace(":", "") ||
    "http";
  if (forwardedHost) {
    return `${forwardedProto}://${forwardedHost}`;
  }
  return req.nextUrl.origin;
}

export function getAppBaseUrl(requestOrigin?: string): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, "");
  }
  if (requestOrigin) {
    return requestOrigin.replace(/\/+$/, "");
  }
  return "http://localhost:3000";
}

export function buildPublicQrUrl(qrUid: string, requestOrigin?: string): string {
  return `${getAppBaseUrl(requestOrigin)}/e/${encodeURIComponent(qrUid)}`;
}

export async function generateQrSvg(url: string): Promise<string> {
  return QRCode.toString(url, {
    type: "svg",
    errorCorrectionLevel: "H",
    margin: 2,
    width: 320,
    color: {
      dark: "#0f2342",
      light: "#ffffff",
    },
  });
}

export async function generateQrDataUrl(url: string): Promise<string> {
  return QRCode.toDataURL(url, {
    errorCorrectionLevel: "H",
    margin: 2,
    width: 512,
    color: {
      dark: "#0f2342",
      light: "#ffffff",
    },
  });
}
