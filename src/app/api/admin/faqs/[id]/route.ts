import { NextRequest } from "next/server";
import { z } from "zod";
import { assertCsrf, jsonError, jsonOk } from "@/lib/api-helpers";
import { getAdminSession } from "@/lib/auth";
import { execute, getDb } from "@/lib/db";

const schema = z.object({
  question: z.string().trim().min(5).max(300),
  answer: z.string().trim().min(5).max(2000),
  sort_order: z.coerce.number().int().min(0).max(999),
  is_published: z.boolean(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getAdminSession();
    if (!session) return jsonError("Unauthorized", 401);
    const csrfErr = assertCsrf(req, session.csrfToken);
    if (csrfErr) return csrfErr;

    const { id } = await context.params;
    const faqId = Number(id);
    if (!Number.isInteger(faqId) || faqId <= 0) return jsonError("Invalid FAQ ID", 400);

    const body = await req.json().catch(() => null);
    const parsed = schema.safeParse(body);
    if (!parsed.success) return jsonError("Invalid FAQ update", 400);

    const db = await getDb();
    await execute(
      db,
      `UPDATE faqs SET question = ?, answer = ?, sort_order = ?, is_published = ?, updated_at = datetime('now')
       WHERE id = ?`,
      [
        parsed.data.question,
        parsed.data.answer,
        parsed.data.sort_order,
        parsed.data.is_published ? 1 : 0,
        faqId,
      ]
    );

    return jsonOk({ success: true });
  } catch (err) {
    console.error("Update FAQ error:", err);
    return jsonError("Failed to update FAQ", 500);
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getAdminSession();
    if (!session) return jsonError("Unauthorized", 401);
    const csrfErr = assertCsrf(req, session.csrfToken);
    if (csrfErr) return csrfErr;

    const { id } = await context.params;
    const faqId = Number(id);
    if (!Number.isInteger(faqId) || faqId <= 0) return jsonError("Invalid FAQ ID", 400);

    const db = await getDb();
    await execute(db, "DELETE FROM faqs WHERE id = ?", [faqId]);
    return jsonOk({ success: true });
  } catch (err) {
    console.error("Delete FAQ error:", err);
    return jsonError("Failed to delete FAQ", 500);
  }
}
