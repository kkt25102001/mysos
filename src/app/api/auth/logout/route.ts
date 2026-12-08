import { NextRequest } from "next/server";
import { assertCsrf, jsonOk } from "@/lib/api-helpers";
import { clearSessionCookie, getCustomerSession } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const session = await getCustomerSession();
  if (session) {
    const csrfErr = assertCsrf(req, session.csrfToken);
    if (csrfErr) return csrfErr;
  }
  await clearSessionCookie("customer");
  return jsonOk({ success: true });
}
