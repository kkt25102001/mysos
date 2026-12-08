import { jsonError, jsonOk } from "@/lib/api-helpers";
import { getPublicSiteData } from "@/lib/public-data";

export async function GET() {
  try {
    const data = await getPublicSiteData();
    return jsonOk(data);
  } catch (err) {
    console.error("Public site-data error:", err);
    return jsonError("Failed to load site data", 500);
  }
}
