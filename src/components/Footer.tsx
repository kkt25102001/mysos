import Link from "next/link";
import { Lock, QrCode, ShieldCheck } from "lucide-react";

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-[#0B1F3A] text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-1">
            <div className="flex items-center gap-2.5 text-white">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-400">
                <QrCode className="h-5 w-5" />
              </div>
              <span className="text-lg font-bold tracking-tight">MYSOS • Smart Emergency QR</span>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-slate-300">
              Your Car. Your Safety. One Smart QR. Download your personalized QR card as PNG or PDF
              and print it anytime—connecting emergency responders with family members in seconds.
            </p>
            <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" /> Powered by MYSOS - 9408924916
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white">Platform</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/" className="hover:text-emerald-400">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/how-it-works" className="hover:text-emerald-400">
                  How It Works
                </Link>
              </li>
              <li>
                <Link href="/pricing" className="hover:text-emerald-400">
                  Pricing Plans
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-emerald-400">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/faq" className="hover:text-emerald-400">
                  FAQ
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white">Account</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/register" className="hover:text-emerald-400">
                  Register & Order QR
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-emerald-400">
                  Customer Login
                </Link>
              </li>
              <li>
                <Link href="/dashboard" className="hover:text-emerald-400">
                  Customer Dashboard
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-emerald-400">
                  Contact Support
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
              Legal & Admin
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/privacy" className="hover:text-emerald-400">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-emerald-400">
                  Terms & Conditions
                </Link>
              </li>
              <li>
                <Link
                  href="/admin/login"
                  className="inline-flex items-center gap-1.5 text-slate-300 hover:text-emerald-400"
                >
                  <Lock className="h-3.5 w-3.5" /> Admin Portal
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-8 text-xs text-slate-400 sm:flex-row">
          <p>© {new Date().getFullYear()} Smart Emergency QR. All rights reserved.</p>
          <p>Emergency Assistance Platform • Dial 112 for National Emergency Services</p>
        </div>
      </div>
    </footer>
  );
}
