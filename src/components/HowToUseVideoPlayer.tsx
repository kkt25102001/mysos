"use client";

import { useEffect, useState } from "react";
import {
  CarFront,
  CheckCircle2,
  Download,
  MessageCircle,
  Pause,
  PhoneCall,
  Play,
  QrCode,
  RotateCcw,
  ScanLine,
  ShieldCheck,
} from "lucide-react";

const SCENES = [
  {
    step: "01",
    title: "Register & Add 2 Contacts",
    subtitle: "Enter car details, Primary & Secondary contacts, and pay ₹349 via UPI.",
    durationLabel: "0:00 – 0:04",
  },
  {
    step: "02",
    title: "Download & Stick QR",
    subtitle: "Admin activates your AlertRide QR. Download PNG/PDF & place on windshield.",
    durationLabel: "0:04 – 0:08",
  },
  {
    step: "03",
    title: "Scan With Any Camera",
    subtitle: "Bystander or responder scans the sticker — zero app or login required.",
    durationLabel: "0:08 – 0:12",
  },
  {
    step: "04",
    title: "1-Tap Call & WhatsApp",
    subtitle: "Shows Primary & Secondary contact names with hidden digits & instant Call.",
    durationLabel: "0:12 – 0:16",
  },
] as const;

export default function HowToUseVideoPlayer() {
  const [activeScene, setActiveScene] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!playing) return;
    const tickMs = 80;
    const sceneDurationMs = 4000;
    const stepInc = (tickMs / sceneDurationMs) * 100;

    const timer = setInterval(() => {
      setProgress((prev) => {
        if (prev + stepInc >= 100) {
          setActiveScene((s) => (s + 1) % SCENES.length);
          return 0;
        }
        return prev + stepInc;
      });
    }, tickMs);

    return () => clearInterval(timer);
  }, [playing]);

  function selectScene(index: number) {
    setActiveScene(index);
    setProgress(0);
  }

  const scene = SCENES[activeScene];

  return (
    <div className="overflow-hidden rounded-3xl border border-slate-200 bg-[#0B1F3A] text-white shadow-2xl">
      {/* Player Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-2.5 w-2.5 animate-pulse rounded-full bg-red-500" />
          <span className="text-xs font-bold uppercase tracking-wider text-slate-200">
            Quick Video Guide • How To Use AlertRide
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-white/10 px-2.5 py-0.5 font-mono text-[11px] text-slate-200">
            {scene.durationLabel}
          </span>
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            aria-label={playing ? "Pause walkthrough" : "Play walkthrough"}
            className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-red-700"
          >
            {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {playing ? "Pause" : "Play"}
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveScene(0);
              setProgress(0);
              setPlaying(true);
            }}
            aria-label="Replay walkthrough"
            className="rounded-lg bg-white/10 p-1.5 text-slate-200 transition hover:bg-white/20"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Animated Stage */}
      <div className="relative min-h-[290px] bg-gradient-to-br from-[#0B1F3A] via-[#10294d] to-[#071936] p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <span className="inline-block rounded-full bg-red-600/20 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-red-300">
              Step {scene.step} of 04
            </span>
            <h3 className="mt-1 text-lg font-extrabold text-white">{scene.title}</h3>
            <p className="mt-0.5 text-xs text-slate-300">{scene.subtitle}</p>
          </div>
        </div>

        {/* Scene Visuals */}
        <div className="mt-3 rounded-2xl border border-white/15 bg-white/95 p-4 text-slate-900 shadow-inner">
          {activeScene === 0 && (
            <div className="space-y-2.5 animate-[fadeSlide_0.45s_ease-out]">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <div className="flex items-center gap-2">
                  <CarFront className="h-4 w-4 text-red-600" />
                  <span className="text-xs font-extrabold text-[#0B1F3A]">
                    AlertRide SMART QR • ₹349
                  </span>
                </div>
                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                  1-Time Plan
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-xl bg-slate-50 p-2.5 ring-1 ring-slate-200">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Vehicle</p>
                  <p className="font-bold text-[#0B1F3A]">GJ01AB1234</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-2.5 ring-1 ring-slate-200">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Contacts</p>
                  <p className="font-bold text-red-600">Primary &amp; Secondary</p>
                </div>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-800">
                <span>Pay ₹349 via UPI QR</span>
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              </div>
            </div>
          )}

          {activeScene === 1 && (
            <div className="flex flex-col items-center justify-between gap-4 sm:flex-row animate-[fadeSlide_0.45s_ease-out]">
              <div className="flex items-center gap-3">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-[#0B1F3A] bg-white p-2 shadow-sm">
                  <QrCode className="h-11 w-11 text-[#0B1F3A]" />
                </div>
                <div>
                  <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold uppercase text-red-700">
                    Activated!
                  </span>
                  <p className="mt-1 text-sm font-extrabold text-[#0B1F3A]">
                    Ready for Windshield
                  </p>
                  <p className="text-xs text-slate-600">
                    Instant PNG &amp; Print-Ready A5 PDF
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <span className="inline-flex items-center gap-1 rounded-xl bg-[#0B1F3A] px-3 py-2 text-xs font-semibold text-white">
                  <Download className="h-3.5 w-3.5 text-red-400" /> PNG
                </span>
                <span className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-[#0B1F3A]">
                  <Download className="h-3.5 w-3.5 text-red-600" /> PDF
                </span>
              </div>
            </div>
          )}

          {activeScene === 2 && (
            <div className="flex items-center justify-between gap-4 animate-[fadeSlide_0.45s_ease-out]">
              <div className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-2 border-red-600 bg-slate-50">
                <QrCode className="h-12 w-12 text-[#0B1F3A]" />
                <div className="absolute inset-x-1 top-1/2 h-0.5 -translate-y-1/2 animate-bounce bg-red-600 shadow-[0_0_8px_#dc2626]" />
              </div>
              <div className="flex-1">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-red-600">
                  <ScanLine className="h-4 w-4" /> Scanning With Phone Camera...
                </div>
                <p className="mt-1 text-sm font-extrabold text-[#0B1F3A]">
                  Zero App • Zero Login Needed
                </p>
                <p className="mt-0.5 text-xs text-slate-600">
                  Opens AlertRide emergency profile directly in mobile browser within 1 second.
                </p>
              </div>
            </div>
          )}

          {activeScene === 3 && (
            <div className="space-y-2.5 animate-[fadeSlide_0.45s_ease-out]">
              <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                <div>
                  <span className="rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-red-800">
                    Primary Number
                  </span>
                  <p className="mt-0.5 text-xs font-bold text-[#0B1F3A]">
                    Priya Patel • Spouse
                  </p>
                </div>
                <span className="rounded-md bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-500 ring-1 ring-slate-200">
                  Number Hidden
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-red-600 py-2 text-xs font-bold text-white shadow-sm">
                  <PhoneCall className="h-3.5 w-3.5" /> Call Now
                </div>
                <div className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0B1F3A] py-2 text-xs font-bold text-white">
                  <MessageCircle className="h-3.5 w-3.5 text-red-400" /> WhatsApp
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Interactive Timeline Scrubber */}
      <div className="grid grid-cols-2 gap-1.5 border-t border-white/10 bg-[#08172e] p-3 sm:grid-cols-4">
        {SCENES.map((item, idx) => {
          const isCurrent = idx === activeScene;
          return (
            <button
              key={item.step}
              type="button"
              onClick={() => selectScene(idx)}
              className={`group relative overflow-hidden rounded-xl px-3 py-2 text-left transition ${
                isCurrent ? "bg-white/15 ring-1 ring-red-500/60" : "bg-white/5 hover:bg-white/10"
              }`}
            >
              <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider">
                <span className={isCurrent ? "text-red-400" : "text-slate-400"}>
                  Step {item.step}
                </span>
                {idx < activeScene && <ShieldCheck className="h-3 w-3 text-emerald-400" />}
              </div>
              <p className="mt-0.5 truncate text-xs font-semibold text-white">{item.title}</p>
              <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full bg-red-500 transition-all duration-75"
                  style={{
                    width: isCurrent ? `${progress}%` : idx < activeScene ? "100%" : "0%",
                  }}
                />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
