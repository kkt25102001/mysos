import { Mail, MapPin, Phone } from "lucide-react";
import ContactForm from "@/components/ContactForm";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import { getPublicSiteData } from "@/lib/public-data";

export const dynamic = "force-dynamic";

export default async function ContactPage() {
  const { settings } = await getPublicSiteData();

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Navbar />
      <main className="flex-1 bg-slate-50/50 py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <p className="text-xs font-bold uppercase tracking-widest text-emerald-600">
              Contact Us
            </p>
            <h1 className="mt-2 text-4xl font-extrabold tracking-tight text-[#0B1F3A]">
              We&apos;re Here To Help
            </h1>
            <p className="mt-3 text-slate-600">
              Have questions about manual payment verification, sticker dispatch, or family plans?
            </p>
          </div>

          <div className="mt-12 grid gap-8 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-4">
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex items-start gap-3">
                  <Phone className="mt-1 h-5 w-5 text-emerald-600" />
                  <div>
                    <h2 className="text-sm font-bold text-[#0B1F3A]">Support Phone</h2>
                    <p className="mt-1 text-sm text-slate-600">{settings.support_phone}</p>
                  </div>
                </div>
              </div>
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex items-start gap-3">
                  <Mail className="mt-1 h-5 w-5 text-emerald-600" />
                  <div>
                    <h2 className="text-sm font-bold text-[#0B1F3A]">Email Support</h2>
                    <p className="mt-1 text-sm text-slate-600">{settings.support_email}</p>
                  </div>
                </div>
              </div>
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex items-start gap-3">
                  <MapPin className="mt-1 h-5 w-5 text-emerald-600" />
                  <div>
                    <h2 className="text-sm font-bold text-[#0B1F3A]">Operations Hub</h2>
                    <p className="mt-1 text-sm text-slate-600">{settings.office_city}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-8">
              <ContactForm />
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
