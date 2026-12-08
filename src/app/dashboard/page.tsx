import { redirect } from "next/navigation";
import CustomerDashboardClient from "@/components/CustomerDashboardClient";
import { getCustomerSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await getCustomerSession();
  if (!session) {
    redirect("/login");
  }
  return <CustomerDashboardClient />;
}
