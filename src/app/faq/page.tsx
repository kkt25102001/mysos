import Link from "next/link";
import FaqAccordion from "@/components/FaqAccordion";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import { getPublicSiteData } from "@/lib/public-data";

export const dynamic = "force-dynamic";

export default async function FaqPage() {
  const { faqs } = await getPublicSiteData();

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Navbar />
      <main className="flex-1 bg-slate-50/50 py-16">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <p className="text-xs font-bold uppercase tracking-widest text-emerald-600">FAQ</p>
            <h1 className="mt-2 text-4xl font-extrabold tracking-tight text-[#0B1F3A]">
              Frequently Asked Questions
            </h1>
            <p className="mt-3 text-slate-600">
              Everything you need to know about Smart Emergency QR stickers, privacy controls, and
              activation.
            </p>
          </div>

          <div className="mt-10">
            <FaqAccordion faqs={faqs} />
          </div>

          <div className="mt-10 rounded-2xl border border-slate-200 bg-white p-6 text-center">
            <p className="text-sm text-slate-600">Still have a question not listed above?</p>
            <Link
              href="/contact"
              className="mt-3 inline-block rounded-xl bg-[#0B1F3A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#132d52]"
            >
              Contact Support
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
