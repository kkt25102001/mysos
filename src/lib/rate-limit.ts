import crypto from "node:crypto";
import { NextRequest } from "next/server";
import { execute, getDb, queryOne } from "./db";

export function getClientIp(req: NextRequest): string {
  const cfIp = req.headers.get("cf-connecting-ip");
  if (cfIp) return cfIp.trim();
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return "127.0.0.1";
}

export function hashIp(ip: string): string {
  const salt = process.env.AUTH_SECRET || "smart-emergency-qr-salt";
  return crypto.createHash("sha256").update(`${ip}:${salt}`).digest("hex").slice(0, 24);
}

export async function checkRateLimit(
  bucket: string,
  identifier: string,
  limit: number,
  windowMs: number
): Promise<{ allowed: boolean; remaining: number; resetAt: number }> {
  const db = await getDb();
  const key = `${bucket}:${identifier}`;
  const now = Date.now();

  const existing = await queryOne<{ count: number; reset_at: number }>(
    db,
    "SELECT count, reset_at FROM rate_limits WHERE key = ?",
    [key]
  );

  if (!existing || existing.reset_at <= now) {
    const nextReset = now + windowMs;
    await execute(
      db,
      `INSERT INTO rate_limits (key, count, reset_at)
       VALUES (?, 1, ?)
       ON CONFLICT(key) DO UPDATE SET count = 1, reset_at = excluded.reset_at`,
      [key, nextReset]
    );
    return { allowed: true, remaining: Math.max(0, limit - 1), resetAt: nextReset };
  }

  if (existing.count >= limit) {
    return { allowed: false, remaining: 0, resetAt: existing.reset_at };
  }

  const nextCount = existing.count + 1;
  await execute(db, "UPDATE rate_limits SET count = ? WHERE key = ?", [nextCount, key]);
  return { allowed: true, remaining: Math.max(0, limit - nextCount), resetAt: existing.reset_at };
}
