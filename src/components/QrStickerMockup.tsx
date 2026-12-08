"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { CarFront, PhoneCall, ShieldAlert, ShieldCheck } from "lucide-react";

export default function QrStickerMockup() {
  const [qrDataUrl, setQrDataUrl] = useState<string>("");

  useEffect(() => {
    const sampleUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}/how-it-works`
        : "https://smartemergencyqr.in/how-it-works";

    QRCode.toDataURL(sampleUrl, {
      width: 220,
      margin: 1,
      errorCorrectionLevel: "H",
      color: { dark: "#0B1F3A", light: "#FFFFFF" },
    })
      .then(setQrDataUrl)
      .catch(() => {});
  }, []);

  return (
    <div className="relative mx-auto w-full max-w-sm">
      <div className="absolute -inset-4 rounded-3xl bg-gradient-to-tr from-emerald-500/20 via-[#0B1F3A]/10 to-sky-400/20 blur-2xl" />
      <div className="relative overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl">
        {/* Top Safety Banner */}
        <div className="bg-[#0B1F3A] px-5 py-4 text-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500 text-white">
                <ShieldAlert className="h-4 w-4" />
              </span>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                  MYSOS • In Case Of Emergency
                </p>
                <p className="text-sm font-semibold">Scan For Family Contacts</p>
              </div>
            </div>
            <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-mono text-emerald-300">
              ID: KT10001
            </span>
          </div>
        </div>

        {/* Sticker Body */}
        <div className="flex flex-col items-center px-6 py-6 text-center">
          <div className="rounded-2xl border-2 border-[#0B1F3A]/15 bg-white p-3 shadow-inner">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt="Smart Emergency QR Sample Sticker"
                className="h-44 w-44 rounded-lg"
              />
            ) : (
              <div className="flex h-44 w-44 items-center justify-center rounded-lg bg-slate-100 text-xs text-slate-400">
                Generating QR...
              </div>
            )}
          </div>

          <div className="mt-4 flex items-center gap-2 text-xs font-semibold text-slate-700">
            <CarFront className="h-4 w-4 text-[#0B1F3A]" />
            <span>Download PNG/PDF &amp; Print Yourself</span>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            MYSOS • Contact: 9408924916 • Dwarka
          </p>

          <div className="mt-5 grid w-full grid-cols-2 gap-2.5 text-left">
            <div className="rounded-xl border border-emerald-100 bg-emerald-50/70 p-2.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
                <PhoneCall className="h-3.5 w-3.5" /> 1-Tap Family Call
              </div>
              <p className="mt-0.5 text-[11px] text-emerald-700">Up to 5 prioritized contacts</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0B1F3A]">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" /> Privacy Shield
              </div>
              <p className="mt-0.5 text-[11px] text-slate-600">Hide/mask owner details</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
