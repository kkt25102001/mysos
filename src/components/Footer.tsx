import Link from "next/link";
import { Lock, ShieldCheck } from "lucide-react";
import BrandLogo from "@/components/BrandLogo";

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-[#0B1F3A] text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-1">
            <Link href="/#top" className="inline-block">
              <BrandLogo variant="dark" size="md" />
            </Link>
            <p className="mt-4 text-sm leading-relaxed text-slate-300">
              Your Car. Your Safety. One Smart QR. Download your personalized AlertRide QR card as
              PNG or PDF and print it anytime—connecting emergency responders with family members
              in seconds.
            </p>
            <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-red-400/30 bg-red-600/20 px-3 py-1 text-xs font-semibold text-red-200">
              <ShieldCheck className="h-3.5 w-3.5 text-red-400" /> Powered by AlertRide - 9408924916
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white">Explore</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/#top" className="hover:text-red-400">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/#how-it-works" className="hover:text-red-400">
                  How to Use
                </Link>
              </li>
              <li>
                <Link href="/#features" className="hover:text-red-400">
                  Features &amp; Privacy
                </Link>
              </li>
              <li>
                <Link href="/#pricing" className="hover:text-red-400">
                  ₹349 Safety Plan
                </Link>
              </li>
              <li>
                <Link href="/#about" className="hover:text-red-400">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/#faq" className="hover:text-red-400">
                  FAQ
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white">Account</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/register" className="hover:text-red-400">
                  Register &amp; Order QR
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-red-400">
                  Customer Login
                </Link>
              </li>
              <li>
                <Link href="/dashboard" className="hover:text-red-400">
                  Customer Dashboard
                </Link>
              </li>
              <li>
                <Link href="/#contact" className="hover:text-red-400">
                  Contact Support
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
              Legal &amp; Admin
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/privacy" className="hover:text-red-400">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-red-400">
                  Terms &amp; Conditions
                </Link>
              </li>
              <li>
                <Link
                  href="/admin/login"
                  className="inline-flex items-center gap-1.5 text-slate-300 hover:text-red-400"
                >
                  <Lock className="h-3.5 w-3.5" /> Admin Portal
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-8 text-xs text-slate-400 sm:flex-row">
          <p>© {new Date().getFullYear()} AlertRide. All rights reserved.</p>
          <p>Powered by AlertRide - 9408924916 • Dial 112 for National Emergency Services</p>
        </div>
      </div>
    </footer>
  );
}
