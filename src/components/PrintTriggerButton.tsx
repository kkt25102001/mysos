"use client";

import { Printer } from "lucide-react";

export default function PrintTriggerButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="no-print inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700"
    >
      <Printer className="h-4 w-4" /> Print Sticker Sheet
    </button>
  );
}
