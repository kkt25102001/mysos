import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import PricingGrid from "@/components/PricingGrid";
import { getPublicSiteData } from "@/lib/public-data";

export const dynamic = "force-dynamic";

export default async function PricingPage() {
  const { plans, settings } = await getPublicSiteData();

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Navbar />
      <main className="flex-1 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-widest text-emerald-600">
              Pricing Plans
            </p>
            <h1 className="mt-2 text-4xl font-extrabold tracking-tight text-[#0B1F3A] sm:text-5xl">
              Simple, One-Time Safety Plans
            </h1>
            <p className="mt-4 text-slate-600">
              Pay manually via UPI (<span className="font-semibold text-[#0B1F3A]">{settings.upi_id}</span>) or Cash. No recurring fees or payment gateway surcharges.
            </p>
          </div>

          <div className="mt-14">
            <PricingGrid plans={plans} />
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
