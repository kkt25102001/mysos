import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";

export default function PrivacyPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Navbar />
      <main className="flex-1 py-16">
        <article className="mx-auto max-w-3xl space-y-6 px-4 text-slate-700 sm:px-6">
          <h1 className="text-3xl font-extrabold text-[#0B1F3A]">Privacy Policy</h1>
          <p className="text-sm text-slate-500">Effective Date: December 2026</p>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#0B1F3A]">1. Data We Collect</h2>
            <p className="text-sm leading-relaxed">
              Smart Emergency QR collects only the information required to operate your vehicle
              emergency profile and sticker orders: your name, mobile number, optional email,
              city/state, vehicle details, and prioritized emergency contacts.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#0B1F3A]">2. Public Scan Privacy Controls</h2>
            <p className="text-sm leading-relaxed">
              Your account password, email address, and internal database IDs are never exposed on
              public QR scans. You control visibility toggles for owner name, registration number,
              blood group, city/state, WhatsApp buttons, and optional phone digit masking from your
              Customer Dashboard.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#0B1F3A]">3. Scan Logs & No Location Tracking</h2>
            <p className="text-sm leading-relaxed">
              When someone scans your QR code, we record only the QR ID, date/time, coarse device
              type (e.g., Mobile/Desktop), and a one-way salted rate-limit hash. We never collect
              precise GPS location or personal data about the person scanning the QR.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#0B1F3A]">4. Account & Data Deletion</h2>
            <p className="text-sm leading-relaxed">
              You may edit your emergency contacts, remove vehicles, or permanently delete your
              entire account and associated records directly inside your Customer Dashboard at any
              time.
            </p>
          </section>
        </article>
      </main>
      <Footer />
    </div>
  );
}
