import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";

export default function TermsPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Navbar />
      <main className="flex-1 py-16">
        <article className="mx-auto max-w-3xl space-y-6 px-4 text-slate-700 sm:px-6">
          <h1 className="text-3xl font-extrabold text-[#0B1F3A]">Terms &amp; Conditions</h1>
          <p className="text-sm text-slate-500">Last Updated: December 2026</p>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#0B1F3A]">1. Emergency Assistance Purpose</h2>
            <p className="text-sm leading-relaxed">
              Smart Emergency QR provides a voluntary emergency contact display service for vehicle
              owners. It is not a substitute for official emergency responders. In any medical,
              fire, or road emergency, always dial 112 / 100 / 108 immediately.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#0B1F3A]">2. Accuracy of Contact Information</h2>
            <p className="text-sm leading-relaxed">
              Customers are solely responsible for maintaining accurate vehicle details and obtaining
              consent from listed family emergency contacts.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#0B1F3A]">3. Manual Payment & Activation</h2>
            <p className="text-sm leading-relaxed">
              Sticker orders are processed via manual UPI or cash verification. QR codes remain in
              pending state until verified and activated by an administrator.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#0B1F3A]">4. Misuse & Suspension</h2>
            <p className="text-sm leading-relaxed">
              Accounts posting misleading information or violating applicable laws may be
              deactivated or blocked by administrators.
            </p>
          </section>
        </article>
      </main>
      <Footer />
    </div>
  );
}
