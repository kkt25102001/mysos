"use client";

import { useState } from "react";
import { PlayCircle, QrCode } from "lucide-react";
import HowToUseVideoPlayer from "@/components/HowToUseVideoPlayer";
import QrStickerMockup from "@/components/QrStickerMockup";

export default function HeroInteractiveShowcase() {
  const [mode, setMode] = useState<"video" | "sticker">("video");

  return (
    <div className="space-y-3">
      <div className="inline-flex w-full rounded-2xl border border-slate-200 bg-slate-100 p-1">
        <button
          type="button"
          onClick={() => setMode("video")}
          className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
            mode === "video"
              ? "bg-[#0B1F3A] text-white shadow-sm"
              : "text-slate-600 hover:text-[#0B1F3A]"
          }`}
        >
          <PlayCircle className="h-4 w-4 text-red-400" />
          How to Use (Video Guide)
        </button>
        <button
          type="button"
          onClick={() => setMode("sticker")}
          className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
            mode === "sticker"
              ? "bg-[#0B1F3A] text-white shadow-sm"
              : "text-slate-600 hover:text-[#0B1F3A]"
          }`}
        >
          <QrCode className="h-4 w-4 text-red-400" />
          QR Sticker Preview
        </button>
      </div>

      {mode === "video" ? <HowToUseVideoPlayer /> : <QrStickerMockup />}
    </div>
  );
}
