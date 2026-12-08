import Link from "next/link";
import { ArrowRight, CheckCircle2, QrCode, ShieldCheck, Smartphone, UserPlus } from "lucide-react";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";

export default function HowItWorksPage() {
  const steps = [
    {
      num: "01",
      icon: UserPlus,
      title: "Register Your Vehicle & Priority Contacts",
      desc: "Fill out your profile, car registration number, model, optional blood group, and up to 5 emergency family contacts ranked by priority.",
      points: [
        "Choose Basic, Premium, or Family plan",
        "Set privacy visibility toggles & phone masking",
        "Submit manual UPI transaction reference or cash order",
      ],
    },
    {
      num: "02",
      icon: ShieldCheck,
      title: "Admin Verification & Dynamic QR Generation",
      desc: "Once our admin confirms your payment, your unique non-sequential QR ID (e.g., KT48291) is automatically generated and activated.",
      points: [
        "Download high-res PNG or printable A5 PDF card from dashboard",
        "Get it printed locally or at home — zero courier shipping wait",
        "QR URL never changes even if you edit contacts later",
      ],
    },
    {
      num: "03",
      icon: Smartphone,
      title: "Instant Public Emergency Scan",
      desc: "Place the sticker on your windshield. Any smartphone camera opens your emergency profile immediately with zero app or login needed.",
      points: [
        "One-tap Call & optional WhatsApp family buttons",
        "Respects your privacy visibility toggles in real time",
        "Logs scan timestamp & device type in your dashboard",
      ],
    },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Navbar />
      <main className="flex-1 py-16">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              <QrCode className="h-3.5 w-3.5" /> Dynamic QR Workflow
            </span>
            <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-[#0B1F3A] sm:text-5xl">
              How Smart Emergency QR Works
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-slate-600">
              Designed for reliability in real-world emergencies—zero app dependencies, full privacy
              control, and permanent QR codes.
            </p>
          </div>

          <div className="mt-14 space-y-8">
            {steps.map((s) => (
              <div
                key={s.num}
                className="grid gap-6 rounded-3xl border border-slate-200 bg-white p-8 shadow-sm md:grid-cols-12 md:items-center"
              >
                <div className="md:col-span-2">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#0B1F3A] text-emerald-400">
                    <s.icon className="h-8 w-8" />
                  </div>
                  <p className="mt-2 text-xs font-bold tracking-widest text-emerald-600">
                    STEP {s.num}
                  </p>
                </div>
                <div className="md:col-span-10">
                  <h2 className="text-xl font-bold text-[#0B1F3A]">{s.title}</h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{s.desc}</p>
                  <ul className="mt-4 grid gap-2 sm:grid-cols-3">
                    {s.points.map((pt) => (
                      <li key={pt} className="flex items-start gap-2 text-xs font-medium text-slate-700">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-12 text-center">
            <Link
              href="/register"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-7 py-3.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700"
            >
              Get Your Emergency QR <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
