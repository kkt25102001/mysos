import Link from "next/link";
import { ArrowRight, HeartHandshake, Lock, ShieldCheck, Users } from "lucide-react";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";

export default function AboutPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Navbar />
      <main className="flex-1">
        <section className="border-b border-slate-100 bg-slate-50/70 py-16 sm:py-20">
          <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">
            <p className="text-xs font-bold uppercase tracking-widest text-emerald-600">
              About Smart Emergency QR
            </p>
            <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-[#0B1F3A] sm:text-5xl">
              Built To Save Crucial Minutes On The Road
            </h1>
            <p className="mt-5 text-base leading-relaxed text-slate-600 sm:text-lg">
              In an accident or medical emergency, bystanders and first responders often cannot
              unlock a driver&apos;s phone to notify family members. Smart Emergency QR bridges that
              critical gap using one privacy-respecting windshield QR code.
            </p>
          </div>
        </section>

        <section className="py-16">
          <div className="mx-auto grid max-w-6xl gap-8 px-4 sm:px-6 md:grid-cols-3 lg:px-8">
            <div className="rounded-3xl border border-slate-200 p-8">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                <HeartHandshake className="h-6 w-6" />
              </div>
              <h2 className="mt-5 text-xl font-bold text-[#0B1F3A]">Human-First Design</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                High-contrast emergency pages with direct Call and WhatsApp buttons designed to be
                usable even under stressful roadside conditions.
              </p>
            </div>
            <div className="rounded-3xl border border-slate-200 p-8">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0B1F3A] text-emerald-400">
                <Lock className="h-6 w-6" />
              </div>
              <h2 className="mt-5 text-xl font-bold text-[#0B1F3A]">Zero Unnecessary Tracking</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                We never expose your email or password, never sell data to third-party trackers, and
                let you choose exactly which fields show on scan.
              </p>
            </div>
            <div className="rounded-3xl border border-slate-200 p-8">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                <Users className="h-6 w-6" />
              </div>
              <h2 className="mt-5 text-xl font-bold text-[#0B1F3A]">Made For Families</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Protect a single car or manage up to 3 family vehicles from one dashboard with
                prioritized contacts and instant scan notifications.
              </p>
            </div>
          </div>

          <div className="mx-auto mt-14 max-w-4xl rounded-3xl bg-[#0B1F3A] p-8 text-center text-white sm:p-10">
            <ShieldCheck className="mx-auto h-10 w-10 text-emerald-400" />
            <h2 className="mt-4 text-2xl font-bold">Ready To Protect Your Vehicle?</h2>
            <p className="mt-2 text-sm text-slate-300">
              Start in 2 minutes with manual UPI or cash payment and instant PNG/PDF download after
              verification.
            </p>
            <Link
              href="/register"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-6 py-3 text-sm font-semibold text-white hover:bg-emerald-600"
            >
              Get Your Emergency QR <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
