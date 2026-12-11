import Link from "next/link";
import {
  ArrowRight,
  BellRing,
  CarFront,
  CheckCircle2,
  EyeOff,
  HeartHandshake,
  Lock,
  Mail,
  MapPin,
  Phone,
  PhoneCall,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Users,
} from "lucide-react";
import ContactForm from "@/components/ContactForm";
import FaqAccordion from "@/components/FaqAccordion";
import Footer from "@/components/Footer";
import HeroInteractiveShowcase from "@/components/HeroInteractiveShowcase";
import Navbar from "@/components/Navbar";
import PricingGrid from "@/components/PricingGrid";
import ScrollReveal from "@/components/ScrollReveal";
import { getPublicSiteData } from "@/lib/public-data";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { plans, faqs, settings } = await getPublicSiteData();

  const heroHeadline = settings.hero_headline || "Your Car. Your Safety. One Smart QR.";
  const heroSub =
    settings.hero_subheadline ||
    "Give first responders, passersby, and traffic authorities instant access to your family emergency contacts with one privacy-first AlertRide vehicle QR card.";

  return (
    <div id="top" className="flex min-h-screen flex-col bg-white">
      <Navbar />

      <main className="flex-1">
        {/* HERO + STARTING QUICK GUIDE */}
        <section className="relative overflow-hidden border-b border-slate-100 bg-[radial-gradient(circle_at_top_right,rgba(220,38,38,0.08),transparent_42%),radial-gradient(circle_at_bottom_left,rgba(11,31,58,0.06),transparent_48%)] py-14 sm:py-20">
          <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8">
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-red-200 bg-red-50 px-3.5 py-1.5 text-xs font-semibold text-red-700 shadow-sm">
                <ShieldCheck className="h-4 w-4 text-red-600" />
                AlertRide • Scan • Connect • Get Help
              </div>

              <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-[#0B1F3A] sm:text-5xl lg:text-[3.35rem] lg:leading-[1.1]">
                {heroHeadline}
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
                {heroSub}
              </p>

              {/* Quick 3-step micro-summary right at the top */}
              <div className="mt-6 grid grid-cols-3 gap-2.5 rounded-2xl border border-slate-200/90 bg-white/90 p-3 shadow-sm sm:max-w-xl">
                <div className="rounded-xl bg-slate-50 px-3 py-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-red-600">
                    1. Register
                  </span>
                  <p className="mt-0.5 text-xs font-bold text-[#0B1F3A]">Car + 2 Contacts</p>
                </div>
                <div className="rounded-xl bg-slate-50 px-3 py-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-red-600">
                    2. Print QR
                  </span>
                  <p className="mt-0.5 text-xs font-bold text-[#0B1F3A]">PNG &amp; PDF Card</p>
                </div>
                <div className="rounded-xl bg-slate-50 px-3 py-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-red-600">
                    3. Scan &amp; Call
                  </span>
                  <p className="mt-0.5 text-xs font-bold text-[#0B1F3A]">Zero App Needed</p>
                </div>
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-3.5">
                <Link
                  href="/register"
                  className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-red-600/20 transition hover:bg-red-700"
                >
                  Get Your Emergency QR — ₹349
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/#how-it-works"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-sm font-semibold text-[#0B1F3A] transition hover:bg-slate-50"
                >
                  See Step-by-Step Guide
                </Link>
              </div>

              <div className="mt-8 grid grid-cols-3 gap-3 border-t border-slate-200 pt-6 text-center sm:max-w-lg sm:gap-4 sm:text-left">
                <div>
                  <p className="text-xl font-extrabold text-[#0B1F3A] sm:text-2xl">0 Apps</p>
                  <p className="text-[11px] text-slate-500 sm:text-xs">Works in any camera</p>
                </div>
                <div>
                  <p className="text-xl font-extrabold text-red-600 sm:text-2xl">2 Contacts</p>
                  <p className="text-[11px] text-slate-500 sm:text-xs">Primary &amp; Secondary</p>
                </div>
                <div>
                  <p className="text-xl font-extrabold text-[#0B1F3A] sm:text-2xl">100%</p>
                  <p className="text-[11px] text-slate-500 sm:text-xs">Digits hidden on scan</p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <HeroInteractiveShowcase />
            </div>
          </div>
        </section>

        {/* HOW TO USE — 3-STEP WALKTHROUGH */}
        <section id="how-it-works" className="scroll-mt-20 py-16 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <ScrollReveal>
              <div className="mx-auto max-w-2xl text-center">
                <p className="text-xs font-bold uppercase tracking-widest text-red-600">
                  How To Use AlertRide
                </p>
                <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-[#0B1F3A] sm:text-4xl">
                  Protected In 3 Simple Steps
                </h2>
                <p className="mt-3 text-slate-600">
                  Register once, stick your permanent QR on your windshield, and update your Primary
                  or Secondary contacts anytime without reprinting.
                </p>
              </div>
            </ScrollReveal>

            <div className="mt-12 grid gap-8 md:grid-cols-3">
              {[
                {
                  step: "01",
                  icon: CarFront,
                  title: "Register Vehicle & 2 Contacts",
                  desc: "Add your car details, Primary & Secondary emergency contacts (with names & call/WhatsApp preference), and submit ₹349 via UPI or cash.",
                },
                {
                  step: "02",
                  icon: QrCode,
                  title: "Download PNG / PDF & Print",
                  desc: "Once your payment is verified by admin, download your permanent AlertRide QR card as high-res PNG or A5 PDF and place it on your windshield.",
                },
                {
                  step: "03",
                  icon: PhoneCall,
                  title: "Instant Scan, Zero App Needed",
                  desc: "In any roadside incident or parking issue, scanning shows each contact's name with Primary/Secondary labels—raw digits stay hidden while 1-tap Call & WhatsApp work immediately.",
                },
              ].map((item, idx) => (
                <ScrollReveal key={item.step} delayMs={idx * 110}>
                  <div className="relative h-full rounded-3xl border border-slate-200 bg-white p-8 shadow-sm transition hover:-translate-y-1 hover:border-red-300 hover:shadow-lg">
                    <span className="text-xs font-bold tracking-widest text-red-600">
                      STEP {item.step}
                    </span>
                    <div className="mt-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0B1F3A] text-red-400">
                      <item.icon className="h-6 w-6" />
                    </div>
                    <h3 className="mt-5 text-lg font-bold text-[#0B1F3A]">{item.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.desc}</p>
                  </div>
                </ScrollReveal>
              ))}
            </div>
          </div>
        </section>

        {/* FEATURES & PRIVACY */}
        <section
          id="features"
          className="scroll-mt-20 border-y border-slate-100 bg-slate-50/80 py-16 sm:py-24"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <ScrollReveal>
              <div className="mx-auto max-w-2xl text-center">
                <p className="text-xs font-bold uppercase tracking-widest text-red-600">
                  Engineered For Safety &amp; Privacy
                </p>
                <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-[#0B1F3A] sm:text-4xl">
                  Everything You Need On One Smart Sticker
                </h2>
              </div>
            </ScrollReveal>

            <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  icon: RefreshCw,
                  title: "Dynamic Permanent URL",
                  desc: "Change family phone numbers or vehicle details anytime from your dashboard—your QR sticker never needs reprinting.",
                },
                {
                  icon: EyeOff,
                  title: "Name Shown, Number Hidden",
                  desc: "Scanners see the contact name alongside Primary Number / Secondary Number with 1-tap Call & WhatsApp—without displaying raw phone digits.",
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
              ].map((feat, idx) => (
                <ScrollReveal key={feat.title} delayMs={idx * 70}>
                  <div className="h-full rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-red-200 hover:shadow-md">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-red-600">
                      <feat.icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-4 text-base font-bold text-[#0B1F3A]">{feat.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{feat.desc}</p>
                  </div>
                </ScrollReveal>
              ))}
            </div>
          </div>
        </section>

        {/* SINGLE ₹349 PLAN */}
        <section id="pricing" className="scroll-mt-20 py-16 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <ScrollReveal>
              <div className="mx-auto max-w-2xl text-center">
                <p className="text-xs font-bold uppercase tracking-widest text-red-600">
                  Simple Transparent Pricing
                </p>
                <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-[#0B1F3A] sm:text-4xl">
                  One Complete Safety Plan
                </h2>
                <p className="mt-3 text-slate-600">
                  One-time UPI payment to{" "}
                  <span className="font-semibold text-[#0B1F3A]">{settings.upi_id}</span>. No
                  recurring fees or hidden charges.
                </p>
              </div>
            </ScrollReveal>

            <div className="mt-12 grid items-center gap-8 lg:grid-cols-12">
              <ScrollReveal direction="left" className="lg:col-span-6">
                <div className="rounded-3xl border border-slate-200 bg-slate-50/80 p-7 sm:p-8">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-red-100 px-3 py-1 text-xs font-bold text-red-700">
                    Why ₹349 One-Time?
                  </span>
                  <h3 className="mt-3 text-2xl font-extrabold text-[#0B1F3A]">
                    Lifetime Vehicle QR Card With Zero Renewal Fees
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    Pay once via UPI QR or cash, get verified by our team, and unlock instant PNG
                    and A5 PDF downloads from your personal AlertRide dashboard.
                  </p>
                  <ul className="mt-5 space-y-2.5 text-sm text-slate-700">
                    {[
                      "Covers 1 vehicle with permanent non-sequential QR ID",
                      "Primary & Secondary emergency contacts with 1-tap Call & WhatsApp",
                      "Raw phone numbers stay hidden on scan while showing contact name",
                      "Edit vehicle details, privacy toggles, or contacts anytime",
                    ].map((point) => (
                      <li key={point} className="flex items-start gap-2.5">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </ScrollReveal>

              <ScrollReveal direction="right" className="lg:col-span-6">
                <PricingGrid plans={plans} />
              </ScrollReveal>
            </div>
          </div>
        </section>

        {/* ABOUT ALERTRIDE */}
        <section
          id="about"
          className="scroll-mt-20 border-y border-slate-100 bg-slate-50/70 py-16 sm:py-24"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <ScrollReveal>
              <div className="mx-auto max-w-3xl text-center">
                <p className="text-xs font-bold uppercase tracking-widest text-red-600">
                  About AlertRide
                </p>
                <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-[#0B1F3A] sm:text-4xl">
                  Built To Save Crucial Minutes On The Road
                </h2>
                <p className="mt-4 text-base leading-relaxed text-slate-600">
                  In an accident, towing situation, or medical emergency, bystanders and traffic
                  responders often cannot unlock a driver&apos;s phone to notify family members.
                  AlertRide bridges that critical gap with one privacy-respecting windshield QR.
                </p>
              </div>
            </ScrollReveal>

            <div className="mt-12 grid gap-8 md:grid-cols-3">
              <ScrollReveal delayMs={0}>
                <div className="h-full rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600">
                    <HeartHandshake className="h-6 w-6" />
                  </div>
                  <h3 className="mt-5 text-xl font-bold text-[#0B1F3A]">Human-First Design</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    High-contrast emergency pages with direct Call and WhatsApp buttons designed to
                    work smoothly even under stressful roadside conditions.
                  </p>
                </div>
              </ScrollReveal>

              <ScrollReveal delayMs={100}>
                <div className="h-full rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0B1F3A] text-red-400">
                    <Lock className="h-6 w-6" />
                  </div>
                  <h3 className="mt-5 text-xl font-bold text-[#0B1F3A]">Privacy-First Scanning</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    We never expose your email, password, or raw emergency phone numbers on public
                    QR scans—only contact names with Primary/Secondary Call &amp; WhatsApp actions.
                  </p>
                </div>
              </ScrollReveal>

              <ScrollReveal delayMs={200}>
                <div className="h-full rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600">
                    <Users className="h-6 w-6" />
                  </div>
                  <h3 className="mt-5 text-xl font-bold text-[#0B1F3A]">Instant Family Alerts</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    Protect your vehicle with one permanent QR sticker, Primary &amp; Secondary
                    contacts, and instant scan logs from one clean dashboard.
                  </p>
                </div>
              </ScrollReveal>
            </div>
          </div>
        </section>

        {/* FREQUENTLY ASKED QUESTIONS */}
        <section id="faq" className="scroll-mt-20 py-16 sm:py-24">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            <ScrollReveal>
              <div className="text-center">
                <p className="text-xs font-bold uppercase tracking-widest text-red-600">
                  Got Questions?
                </p>
                <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-[#0B1F3A] sm:text-4xl">
                  Frequently Asked Questions
                </h2>
              </div>
            </ScrollReveal>

            <ScrollReveal delayMs={100}>
              <div className="mt-10">
                <FaqAccordion faqs={faqs} />
              </div>
            </ScrollReveal>
          </div>
        </section>

        {/* CONTACT & SUPPORT */}
        <section
          id="contact"
          className="scroll-mt-20 border-t border-slate-100 bg-slate-50/70 py-16 sm:py-24"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <ScrollReveal>
              <div className="text-center">
                <p className="text-xs font-bold uppercase tracking-widest text-red-600">
                  Contact Us
                </p>
                <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-[#0B1F3A] sm:text-4xl">
                  We&apos;re Here To Help
                </h2>
                <p className="mt-3 text-slate-600">
                  Questions about UPI verification, sticker printing, or your AlertRide account?
                </p>
              </div>
            </ScrollReveal>

            <div className="mt-12 grid gap-8 lg:grid-cols-12">
              <ScrollReveal direction="left" className="space-y-4 lg:col-span-4">
                <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                  <div className="flex items-start gap-3">
                    <Phone className="mt-1 h-5 w-5 text-red-600" />
                    <div>
                      <h3 className="text-sm font-bold text-[#0B1F3A]">Support Phone</h3>
                      <p className="mt-1 text-sm text-slate-600">{settings.support_phone}</p>
                    </div>
                  </div>
                </div>
                <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                  <div className="flex items-start gap-3">
                    <Mail className="mt-1 h-5 w-5 text-red-600" />
                    <div>
                      <h3 className="text-sm font-bold text-[#0B1F3A]">Email Support</h3>
                      <p className="mt-1 text-sm text-slate-600">{settings.support_email}</p>
                    </div>
                  </div>
                </div>
                <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                  <div className="flex items-start gap-3">
                    <MapPin className="mt-1 h-5 w-5 text-red-600" />
                    <div>
                      <h3 className="text-sm font-bold text-[#0B1F3A]">Operations Hub</h3>
                      <p className="mt-1 text-sm text-slate-600">{settings.office_city}</p>
                    </div>
                  </div>
                </div>
              </ScrollReveal>

              <ScrollReveal direction="right" className="lg:col-span-8">
                <ContactForm />
              </ScrollReveal>
            </div>
          </div>
        </section>

        {/* FINAL CALL TO ACTION */}
        <section className="py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <ScrollReveal direction="scale">
              <div className="overflow-hidden rounded-3xl bg-[#0B1F3A] px-6 py-14 text-center text-white shadow-xl sm:px-12">
                <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
                  Protect Every Drive Before You Need It
                </h2>
                <p className="mx-auto mt-4 max-w-2xl text-sm text-slate-300 sm:text-base">
                  Create your dynamic vehicle emergency profile in under 2 minutes and keep your
                  loved ones just one scan away.
                </p>
                <div className="mt-8 flex flex-wrap justify-center gap-4">
                  <Link
                    href="/register"
                    className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-7 py-3.5 text-sm font-semibold text-white transition hover:bg-red-700"
                  >
                    Get Your Emergency QR
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/#contact"
                    className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-7 py-3.5 text-sm font-semibold text-white transition hover:bg-white/20"
                  >
                    Talk To Support
                  </Link>
                </div>
              </div>
            </ScrollReveal>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
