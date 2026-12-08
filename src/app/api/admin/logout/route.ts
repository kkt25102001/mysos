import { NextRequest } from "next/server";
import { assertCsrf, jsonOk } from "@/lib/api-helpers";
import { clearSessionCookie, getAdminSession } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (session) {
    const csrfErr = assertCsrf(req, session.csrfToken);
    if (csrfErr) return csrfErr;
  }
  await clearSessionCookie("admin");
  return jsonOk({ success: true });
}
