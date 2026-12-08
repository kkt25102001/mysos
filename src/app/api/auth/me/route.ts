import { jsonOk } from "@/lib/api-helpers";
import { getCustomerSession } from "@/lib/auth";

export async function GET() {
  const session = await getCustomerSession();
  if (!session) {
    return jsonOk({ authenticated: false, user: null, csrf_token: null });
  }
  return jsonOk({
    authenticated: true,
    user: session.user,
    csrf_token: session.csrfToken,
  });
}
