import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { cookies, headers } from "next/headers";
import { NextRequest } from "next/server";
import { execute, getDb, queryOne } from "./db";
import { ensureSeeded } from "./seed";

export const CUSTOMER_COOKIE_NAME = "seq_customer_session";
export const ADMIN_COOKIE_NAME = "seq_admin_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

function getAuthSecret(): string {
  return process.env.AUTH_SECRET || "dev-only-change-in-production-smart-emergency-qr-secret";
}

function signSessionId(sessionId: string): string {
  const sig = crypto.createHmac("sha256", getAuthSecret()).update(sessionId).digest("hex");
  return `${sessionId}.${sig}`;
}

function verifySignedSessionCookie(rawValue: string | undefined): string | null {
  if (!rawValue) return null;
  const dotIdx = rawValue.lastIndexOf(".");
  if (dotIdx <= 0) return null;
  const sessionId = rawValue.slice(0, dotIdx);
  const sig = rawValue.slice(dotIdx + 1);
  const expected = crypto.createHmac("sha256", getAuthSecret()).update(sessionId).digest("hex");
  const sigBuf = Buffer.from(sig, "utf8");
  const expectedBuf = Buffer.from(expected, "utf8");
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;
  return sessionId;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function createSession(subjectType: "customer" | "admin", subjectId: number) {
  const db = await getDb();
  const sessionId = crypto.randomBytes(32).toString("hex");
  const csrfToken = crypto.randomBytes(24).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS).toISOString();

  await execute(
    db,
    `INSERT INTO sessions (id, subject_type, subject_id, csrf_token, expires_at)
     VALUES (?, ?, ?, ?, ?)`,
    [sessionId, subjectType, subjectId, csrfToken, expiresAt]
  );

  // Opportunistic expired session cleanup
  await execute(db, "DELETE FROM sessions WHERE expires_at < ?", [new Date().toISOString()]);

  const signedValue = signSessionId(sessionId);
  return { sessionId, signedValue, csrfToken, expiresAt };
}

export async function setSessionCookie(
  subjectType: "customer" | "admin",
  signedValue: string
): Promise<void> {
  const cookieStore = await cookies();
  const hdrs = await headers();
  const isHttps =
    hdrs.get("x-forwarded-proto") === "https" ||
    (process.env.NEXT_PUBLIC_APP_URL || "").startsWith("https://");
  const name = subjectType === "admin" ? ADMIN_COOKIE_NAME : CUSTOMER_COOKIE_NAME;
  cookieStore.set(name, signedValue, {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttps,
    path: "/",
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  });
}

export async function clearSessionCookie(subjectType: "customer" | "admin"): Promise<void> {
  const cookieStore = await cookies();
  const name = subjectType === "admin" ? ADMIN_COOKIE_NAME : CUSTOMER_COOKIE_NAME;
  const raw = cookieStore.get(name)?.value;
  const sessionId = verifySignedSessionCookie(raw);
  if (sessionId) {
    const db = await getDb();
    await execute(db, "DELETE FROM sessions WHERE id = ?", [sessionId]);
  }
  cookieStore.delete(name);
}

export interface CustomerSessionData {
  sessionId: string;
  csrfToken: string;
  user: {
    id: number;
    full_name: string;
    mobile: string;
    email: string | null;
    city: string;
    state: string;
    is_blocked: number;
    created_at: string;
  };
}

export interface AdminSessionData {
  sessionId: string;
  csrfToken: string;
  admin: {
    id: number;
    username: string;
    email: string;
    full_name: string;
    role: string;
  };
}

export async function getCustomerSession(): Promise<CustomerSessionData | null> {
  await ensureSeeded();
  const cookieStore = await cookies();
  const raw = cookieStore.get(CUSTOMER_COOKIE_NAME)?.value;
  const sessionId = verifySignedSessionCookie(raw);
  if (!sessionId) return null;

  const db = await getDb();
  const row = await queryOne<{
    session_id: string;
    csrf_token: string;
    expires_at: string;
    id: number;
    full_name: string;
    mobile: string;
    email: string | null;
    city: string;
    state: string;
    is_blocked: number;
    created_at: string;
  }>(
    db,
    `SELECT s.id AS session_id, s.csrf_token, s.expires_at,
            u.id, u.full_name, u.mobile, u.email, u.city, u.state, u.is_blocked, u.created_at
     FROM sessions s
     JOIN users u ON u.id = s.subject_id
     WHERE s.id = ? AND s.subject_type = 'customer'
     LIMIT 1`,
    [sessionId]
  );

  if (!row) return null;
  if (row.expires_at < new Date().toISOString() || row.is_blocked === 1) {
    return null;
  }

  return {
    sessionId: row.session_id,
    csrfToken: row.csrf_token,
    user: {
      id: row.id,
      full_name: row.full_name,
      mobile: row.mobile,
      email: row.email,
      city: row.city,
      state: row.state,
      is_blocked: row.is_blocked,
      created_at: row.created_at,
    },
  };
}

export async function getAdminSession(): Promise<AdminSessionData | null> {
  await ensureSeeded();
  const cookieStore = await cookies();
  const raw = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  const sessionId = verifySignedSessionCookie(raw);
  if (!sessionId) return null;

  const db = await getDb();
  const row = await queryOne<{
    session_id: string;
    csrf_token: string;
    expires_at: string;
    id: number;
    username: string;
    email: string;
    full_name: string;
    role: string;
    is_active: number;
  }>(
    db,
    `SELECT s.id AS session_id, s.csrf_token, s.expires_at,
            a.id, a.username, a.email, a.full_name, a.role, a.is_active
     FROM sessions s
     JOIN admin_users a ON a.id = s.subject_id
     WHERE s.id = ? AND s.subject_type = 'admin'
     LIMIT 1`,
    [sessionId]
  );

  if (!row || row.expires_at < new Date().toISOString() || row.is_active !== 1) {
    return null;
  }

  return {
    sessionId: row.session_id,
    csrfToken: row.csrf_token,
    admin: {
      id: row.id,
      username: row.username,
      email: row.email,
      full_name: row.full_name,
      role: row.role,
    },
  };
}

export function verifyCsrf(req: NextRequest, expectedToken: string): boolean {
  const headerToken = req.headers.get("x-csrf-token");
  if (!headerToken) return false;
  const a = Buffer.from(headerToken, "utf8");
  const b = Buffer.from(expectedToken, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
