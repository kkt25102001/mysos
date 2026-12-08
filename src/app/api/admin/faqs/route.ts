import { NextRequest } from "next/server";
import { z } from "zod";
import { assertCsrf, jsonError, jsonOk } from "@/lib/api-helpers";
import { getAdminSession } from "@/lib/auth";
import { execute, getDb } from "@/lib/db";

const schema = z.object({
  question: z.string().trim().min(5).max(300),
  answer: z.string().trim().min(5).max(2000),
  sort_order: z.coerce.number().int().min(0).max(999).default(0),
  is_published: z.boolean().default(true),
});

export async function POST(req: NextRequest) {
  try {
    const session = await getAdminSession();
    if (!session) return jsonError("Unauthorized", 401);
    const csrfErr = assertCsrf(req, session.csrfToken);
    if (csrfErr) return csrfErr;

    const body = await req.json().catch(() => null);
    const parsed = schema.safeParse(body);
    if (!parsed.success) return jsonError("Invalid FAQ fields", 400);

    const db = await getDb();
    const res = await execute(
      db,
      `INSERT INTO faqs (question, answer, sort_order, is_published)
       VALUES (?, ?, ?, ?)`,
      [
        parsed.data.question,
        parsed.data.answer,
        parsed.data.sort_order,
        parsed.data.is_published ? 1 : 0,
      ]
    );

    return jsonOk({ success: true, id: res.last_row_id }, 201);
  } catch (err) {
    console.error("Create FAQ error:", err);
    return jsonError("Failed to create FAQ", 500);
  }
}
