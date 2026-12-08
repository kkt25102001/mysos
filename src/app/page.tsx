import Link from "next/link";
import {
  ArrowRight,
  BellRing,
  CarFront,
  EyeOff,
  Lock,
  PhoneCall,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import FaqAccordion from "@/components/FaqAccordion";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import PricingGrid from "@/components/PricingGrid";
import QrStickerMockup from "@/components/QrStickerMockup";
import { getPublicSiteData } from "@/lib/public-data";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { plans, faqs, settings } = await getPublicSiteData();

  const heroHeadline = settings.hero_headline || "Your Car. Your Safety. One Smart QR.";
  const heroSub =
    settings.hero_subheadline ||
    "Give first responders, passersby, and traffic authorities instant access to your family emergency contacts with one privacy-first windshield QR sticker.";

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Navbar />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-slate-100 bg-gradient-to-b from-slate-50/80 via-white to-white py-16 sm:py-24">
          <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-emerald-800">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                Dynamic Emergency QR System for Car Owners
              </div>

              <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-[#0B1F3A] sm:text-5xl lg:text-6xl">
                {heroHeadline}
              </h1>

              <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
                {heroSub}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  href="/register"
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-emerald-600/20 transition hover:bg-emerald-700"
                >
                  Get Your Emergency QR
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/how-it-works"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-sm font-semibold text-[#0B1F3A] transition hover:bg-slate-50"
                >
                  See How It Works
                </Link>
              </div>

              <div className="mt-10 grid grid-cols-3 gap-3 border-t border-slate-200 pt-8 text-center sm:max-w-lg sm:gap-4 sm:text-left">
                <div>
                  <p className="text-xl font-extrabold text-[#0B1F3A] sm:text-2xl">0 Apps</p>
                  <p className="text-[11px] text-slate-500 sm:text-xs">Works in any camera</p>
                </div>
                <div>
                  <p className="text-xl font-extrabold text-emerald-600 sm:text-2xl">2 Contacts</p>
                  <p className="text-[11px] text-slate-500 sm:text-xs">Priority family calling</p>
                </div>
                <div>
                  <p className="text-xl font-extrabold text-[#0B1F3A] sm:text-2xl">100%</p>
                  <p className="text-[11px] text-slate-500 sm:text-xs">Privacy-controlled</p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5">
              <QrStickerMockup />
            </div>
          </div>
        </section>

        {/* How It Works in 3 Steps */}
        <section className="py-16 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-bold uppercase tracking-widest text-emerald-600">
                Simple 3-Step Setup
              </p>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-[#0B1F3A] sm:text-4xl">
                How Smart Emergency QR Works
              </h2>
              <p className="mt-3 text-slate-600">
                Register once, place your unique sticker on your windshield, and keep emergency
                contacts updated anytime without reprinting.
              </p>
            </div>

            <div className="mt-12 grid gap-8 md:grid-cols-3">
              {[
                {
                  step: "01",
                  icon: CarFront,
                  title: "Register Vehicle & Family",
                  desc: "Add your car details, up to 5 prioritized emergency contacts, and choose exactly what information is visible publicly.",
                },
                {
                  step: "02",
                  icon: QrCode,
                  title: "Download PNG / PDF & Print",
                  desc: "Once your manual UPI or cash order is verified, download your permanent MYSOS QR card as PNG or PDF from your dashboard and print it yourself.",
                },
                {
                  step: "03",
                  icon: PhoneCall,
                  title: "Instant Scan, Zero Login",
                  desc: "In any roadside incident or parking emergency, scanning the QR opens direct Call & WhatsApp buttons for your family.",
                },
              ].map((item) => (
                <div
                  key={item.step}
                  className="relative rounded-3xl border border-slate-200 bg-white p-8 shadow-sm transition hover:border-emerald-300 hover:shadow-md"
                >
                  <span className="text-xs font-bold tracking-widest text-emerald-600">
                    STEP {item.step}
                  </span>
                  <div className="mt-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0B1F3A] text-emerald-400">
                    <item.icon className="h-6 w-6" />
                  </div>
                  <h3 className="mt-5 text-lg font-bold text-[#0B1F3A]">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Benefits & Features */}
        <section className="border-y border-slate-100 bg-slate-50/70 py-16 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-bold uppercase tracking-widest text-emerald-600">
                Engineered For Safety & Privacy
              </p>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-[#0B1F3A] sm:text-4xl">
                Everything You Need On One Smart Sticker
              </h2>
            </div>

            <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  icon: RefreshCw,
                  title: "Dynamic Permanent URL",
                  desc: "Change family phone numbers or vehicle details anytime from your dashboard—your QR sticker never needs reprinting.",
                },
                {
                  icon: EyeOff,
                  title: "Granular Privacy Controls",
                  desc: "Toggle visibility for owner name, license plate, blood group, and optionally mask phone digits while keeping 1-tap Call.",
                },
                {
                  icon: Smartphone,
                  title: "No App Or Scanner Login",
                  desc: "Anyone with a smartphone camera can scan and reach your emergency contacts immediately in a clean mobile view.",
                },
                {
                  icon: BellRing,
                  title: "Internal Scan Logs",
                  desc: "Every QR scan is logged inside your dashboard with date, time, and device type—without tracking scanner GPS or PII.",
                },
                {
                  icon: Lock,
                  title: "Encrypted & Secure",
                  desc: "Protected with strong password hashing, HTTP-only session cookies, and random non-sequential QR IDs.",
                },
                {
                  icon: QrCode,
                  title: "Instant PNG & PDF Stickers",
                  desc: "Download high-resolution PNG and print-ready A5 PDF windshield stickers directly from your customer dashboard.",
                },
              ].map((feat) => (
                <div
                  key={feat.title}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                    <feat.icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-[#0B1F3A]">{feat.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{feat.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Pricing Plans */}
        <section id="pricing" className="py-16 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-bold uppercase tracking-widest text-emerald-600">
                Transparent Plans
              </p>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-[#0B1F3A] sm:text-4xl">
                Choose Your Safety Plan
              </h2>
              <p className="mt-3 text-slate-600">
                One-time manual UPI or cash payment. No hidden subscriptions or paid third-party APIs.
              </p>
            </div>

            <div className="mt-12">
              <PricingGrid plans={plans} />
            </div>
          </div>
        </section>

        {/* Frequently Asked Questions */}
        <section id="faq" className="border-t border-slate-100 bg-slate-50/70 py-16 sm:py-24">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            <div className="text-center">
              <p className="text-xs font-bold uppercase tracking-widest text-emerald-600">
                Got Questions?
              </p>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-[#0B1F3A] sm:text-4xl">
                Frequently Asked Questions
              </h2>
            </div>

            <div className="mt-10">
              <FaqAccordion faqs={faqs} />
            </div>
          </div>
        </section>

        {/* Final Call to Action */}
        <section className="py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="overflow-hidden rounded-3xl bg-[#0B1F3A] px-6 py-14 text-center text-white shadow-xl sm:px-12">
              <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
                Protect Every Drive Before You Need It
              </h2>
              <p className="mx-auto mt-4 max-w-2xl text-sm text-slate-300 sm:text-base">
                Create your dynamic vehicle emergency profile in under 2 minutes and keep your loved
                ones just one scan away.
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-4">
                <Link
                  href="/register"
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-7 py-3.5 text-sm font-semibold text-white transition hover:bg-emerald-600"
                >
                  Get Your Emergency QR
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/contact"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-7 py-3.5 text-sm font-semibold text-white transition hover:bg-white/20"
                >
                  Talk To Support
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
