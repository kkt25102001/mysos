import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import RegistrationForm from "@/components/RegistrationForm";
import { getPublicSiteData } from "@/lib/public-data";

export const dynamic = "force-dynamic";

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ plan?: string }>;
}) {
  const { plan } = await searchParams;
  const { plans, settings } = await getPublicSiteData();

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Navbar />
      <main className="flex-1 py-12 sm:py-16">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 text-center">
            <p className="text-xs font-bold uppercase tracking-widest text-red-600">
              Customer Registration
            </p>
            <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-[#0B1F3A] sm:text-4xl">
              Get Your AlertRide Emergency QR
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              Register your car, configure up to 2 emergency contacts (Primary &amp; Secondary), and submit your manual
              UPI or cash order.
            </p>
          </div>

          <RegistrationForm
            plans={plans}
            initialPlanSlug={plan}
            upiId={settings.upi_id || "smartemergencyqr@upi"}
            upiPayeeName={settings.upi_payee_name || "AlertRide"}
          />
        </div>
      </main>
      <Footer />
    </div>
  );
}
