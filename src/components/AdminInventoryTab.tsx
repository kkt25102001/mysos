"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import QRCode from "qrcode";
import { jsPDF } from "jspdf";
import {
  Download,
  FileText,
  Layers,
  Printer,
  RefreshCw,
  Search,
  ShieldBan,
} from "lucide-react";

interface InventoryItem {
  id: number;
  serial_number: string;
  qr_uid: string;
  qr_url: string;
  batch_code: string;
  status: "available" | "reserved" | "sold" | "activated" | "blocked" | "damaged";
  assigned_order_id: number | null;
  order_number: string | null;
  customer_name: string | null;
  customer_mobile: string | null;
  registration_number: string | null;
  model: string | null;
  replaced_by_qr_uid: string | null;
  activated_at: string | null;
  created_at: string;
}

interface GeneratedSticker {
  serial_number: string;
  qr_uid: string;
  qr_url: string;
  activation_pin: string;
  batch_code: string;
}

interface OrderSummary {
  id: number;
  order_number: string;
  customer_name: string;
  plan_name: string;
}

export default function AdminInventoryTab({
  csrfToken,
  orders,
  onNotify,
}: {
  csrfToken: string;
  orders: OrderSummary[];
  onNotify: (type: "ok" | "err", text: string) => void;
}) {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [summary, setSummary] = useState({
    total: 0,
    available: 0,
    reserved: 0,
    sold: 0,
    activated: 0,
    blocked: 0,
    damaged: 0,
  });
  const [batches, setBatches] = useState<Array<{ batch_code: string; cnt: number }>>([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [batchFilter, setBatchFilter] = useState("all");
  const [searchQ, setSearchQ] = useState("");
  const [loading, setLoading] = useState(true);

  // Bulk generator state
  const [quantity, setQuantity] = useState(100);
  const [customBatch, setCustomBatch] = useState("");
  const [generating, setGenerating] = useState(false);
  const [progressText, setProgressText] = useState("");
  const [recentBatch, setRecentBatch] = useState<GeneratedSticker[]>([]);
  const [pdfGenerating, setPdfGenerating] = useState(false);

  // Row edit state
  const [assignOrderMap, setAssignOrderMap] = useState<Record<number, string>>({});
  const [replaceTargetId, setReplaceTargetId] = useState<number | null>(null);
  const [replaceWithUid, setReplaceWithUid] = useState("");

  const loadInventory = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== "all") params.set("status", statusFilter);
      if (batchFilter !== "all") params.set("batch", batchFilter);
      if (searchQ.trim()) params.set("q", searchQ.trim());

      const res = await fetch(`/api/admin/inventory?${params.toString()}`, {
        cache: "no-store",
      });
      const json = await res.json();
      setItems(json.items || []);
      if (json.summary) setSummary(json.summary);
      setBatches(json.batches || []);
    } catch {
      onNotify("err", "Failed to load QR sticker inventory");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, batchFilter, searchQ, onNotify]);

  useEffect(() => {
    loadInventory();
  }, [loadInventory]);

  async function handleBulkGenerate(qtyToGenerate = quantity) {
    if (qtyToGenerate < 1 || qtyToGenerate > 2000) {
      onNotify("err", "Choose between 1 and 2000 stickers per bulk run.");
      return;
    }

    setGenerating(true);
    setRecentBatch([]);
    const batchCode =
      customBatch.trim() ||
      `BATCH-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${Math.random()
        .toString(36)
        .slice(2, 6)
        .toUpperCase()}`;

    const chunkSize = 100;
    const collected: GeneratedSticker[] = [];

    try {
      let remaining = qtyToGenerate;
      while (remaining > 0) {
        const currentChunk = Math.min(chunkSize, remaining);
        setProgressText(
          `Generating ${collected.length} / ${qtyToGenerate} stickers (bcrypt PIN hashing)...`
        );
        const res = await fetch("/api/admin/inventory/generate", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-csrf-token": csrfToken,
          },
          body: JSON.stringify({
            quantity: currentChunk,
            batch_code: batchCode,
          }),
        });
        const json = await res.json();
        if (!res.ok) {
          throw new Error(json.error || "Batch generation failed");
        }
        collected.push(...(json.stickers || []));
        remaining -= currentChunk;
      }

      setRecentBatch(collected);
      setCustomBatch("");
      onNotify(
        "ok",
        `Generated ${collected.length} pre-printed QR stickers (${batchCode}). Download the PDF Sticker Sheet or CSV now!`
      );
      await loadInventory();
    } catch (err) {
      onNotify("err", err instanceof Error ? err.message : "Bulk generation failed");
    } finally {
      setGenerating(false);
      setProgressText("");
    }
  }

  async function handleDownloadPrintPdf(stickersToPrint: GeneratedSticker[]) {
    if (stickersToPrint.length === 0) return;
    setPdfGenerating(true);
    try {
      // A4 Print Sheet: 2 columns x 3 rows = 6 stickers per page
      const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
      const cardW = 90;
      const cardH = 85;
      const startX = 12;
      const startY = 14;
      const gapX = 6;
      const gapY = 7;

      for (let i = 0; i < stickersToPrint.length; i++) {
        if (i > 0 && i % 6 === 0) {
          doc.addPage();
        }
        const slot = i % 6;
        const col = slot % 2;
        const row = Math.floor(slot / 2);
        const x = startX + col * (cardW + gapX);
        const y = startY + row * (cardH + gapY);
        const s = stickersToPrint[i];

        const qrDataUrl = await QRCode.toDataURL(s.qr_url, {
          width: 400,
          margin: 1,
          errorCorrectionLevel: "H",
          color: { dark: "#0B1F3A", light: "#FFFFFF" },
        });

        // Outer cut border
        doc.setDrawColor(11, 31, 58);
        doc.setLineWidth(0.5);
        doc.roundedRect(x, y, cardW, cardH, 3, 3);

        // Navy Header
        doc.setFillColor(11, 31, 58);
        doc.roundedRect(x, y, cardW, 13, 3, 3, "F");
        doc.rect(x, y + 8, cardW, 5, "F");

        doc.setTextColor(16, 185, 129);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(7);
        doc.text("SMART EMERGENCY QR", x + cardW / 2, y + 5, { align: "center" });

        doc.setTextColor(255, 255, 255);
        doc.setFontSize(8.5);
        doc.text("SCAN FOR EMERGENCY CONTACTS", x + cardW / 2, y + 10.5, { align: "center" });

        // QR Code
        doc.addImage(qrDataUrl, "PNG", x + 5, y + 17, 40, 40);

        // Right-side Metadata & Scratch-Off PIN Box
        doc.setTextColor(11, 31, 58);
        doc.setFont("courier", "bold");
        doc.setFontSize(8.5);
        doc.text(s.serial_number, x + 48, y + 23);

        doc.setFont("helvetica", "bold");
        doc.setFontSize(8);
        doc.text(`ID: ${s.qr_uid}`, x + 48, y + 29);

        // Scratch-off PIN Box
        doc.setFillColor(241, 245, 249);
        doc.setDrawColor(148, 163, 184);
        doc.roundedRect(x + 48, y + 34, 38, 17, 2, 2, "FD");
        doc.setTextColor(71, 85, 105);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(5.5);
        doc.text("SCRATCH-OFF ACTIVATION PIN", x + 67, y + 39, { align: "center" });

        doc.setTextColor(11, 31, 58);
        doc.setFont("courier", "bold");
        doc.setFontSize(10);
        doc.text(s.activation_pin, x + 67, y + 46.5, { align: "center" });

        // Bottom Permanent URL
        doc.setFont("helvetica", "normal");
        doc.setFontSize(6.5);
        doc.setTextColor(5, 150, 105);
        doc.text("Scan QR & enter PIN to activate permanently", x + cardW / 2, y + 66, {
          align: "center",
        });

        doc.setFontSize(6);
        doc.setTextColor(100, 116, 139);
        doc.text(s.qr_url, x + cardW / 2, y + 72, { align: "center" });

        doc.setFontSize(5.5);
        doc.text(`Batch: ${s.batch_code}`, x + cardW / 2, y + 79, { align: "center" });
      }

      const fileBatch = stickersToPrint[0]?.batch_code || "batch";
      doc.save(`qr-sticker-sheet-${fileBatch}.pdf`);
    } finally {
      setPdfGenerating(false);
    }
  }

  function handleDownloadBatchPinCsv() {
    if (recentBatch.length === 0) return;
    const header = "Serial Number,QR UID,Permanent URL,Activation PIN,Batch Code";
    const rows = recentBatch.map((s) =>
      [s.serial_number, s.qr_uid, s.qr_url, s.activation_pin, s.batch_code]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(",")
    );
    const blob = new Blob([[header, ...rows].join("\r\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `print-batch-pins-${recentBatch[0]?.batch_code || "batch"}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function updateSticker(id: number, payload: Record<string, unknown>, msg: string) {
    try {
      const res = await fetch(`/api/admin/inventory/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-csrf-token": csrfToken,
        },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Update failed");
      onNotify("ok", msg);
      await loadInventory();
    } catch (err) {
      onNotify("err", err instanceof Error ? err.message : "Failed to update sticker");
    }
  }

  return (
    <div className="space-y-6">
      {/* Status KPIs */}
      <div className="grid gap-3 sm:grid-cols-4 lg:grid-cols-7">
        {[
          { label: "Total", val: summary.total, cls: "text-[#0B1F3A]" },
          { label: "Available", val: summary.available, cls: "text-emerald-600" },
          { label: "Reserved", val: summary.reserved, cls: "text-sky-600" },
          { label: "Sold", val: summary.sold, cls: "text-indigo-600" },
          { label: "Activated", val: summary.activated, cls: "text-emerald-700" },
          { label: "Blocked", val: summary.blocked, cls: "text-red-600" },
          { label: "Damaged", val: summary.damaged, cls: "text-amber-600" },
        ].map((card) => (
          <div
            key={card.label}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
          >
            <p className="text-[11px] font-bold uppercase text-slate-500">{card.label}</p>
            <p className={`mt-1 text-2xl font-extrabold ${card.cls}`}>{card.val}</p>
          </div>
        ))}
      </div>

      {/* Bulk Generator Panel */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold text-[#0B1F3A]">
              <Layers className="h-5 w-5 text-emerald-600" />
              Bulk Pre-Printed QR Sticker Generator
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Generate permanent QR URLs, sequential serial numbers, and bcrypt-hashed scratch-off
              activation PINs in bulk.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a
              href={`/api/admin/inventory/export?status=${encodeURIComponent(
                statusFilter
              )}&batch=${encodeURIComponent(batchFilter)}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50"
            >
              <Download className="h-4 w-4 text-emerald-600" /> Export Inventory CSV
            </a>
            <Link
              href="/admin/inventory/report"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B1F3A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#132d52]"
            >
              <Printer className="h-4 w-4 text-emerald-400" /> Printable Inventory Report
            </Link>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-end gap-3">
          <div>
            <label className="block text-[11px] font-bold uppercase text-slate-500">
              Quick Presets
            </label>
            <div className="mt-1 flex gap-2">
              {[100, 500, 1000].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  disabled={generating}
                  onClick={() => {
                    setQuantity(preset);
                    handleBulkGenerate(preset);
                  }}
                  className="rounded-xl border border-emerald-600 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50"
                >
                  Generate {preset}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase text-slate-500">
              Custom Quantity
            </label>
            <input
              type="number"
              min={1}
              max={2000}
              value={quantity}
              onChange={(e) => setQuantity(Number(e.target.value))}
              className="mt-1 w-28 rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase text-slate-500">
              Batch Name (Optional)
            </label>
            <input
              type="text"
              value={customBatch}
              onChange={(e) => setCustomBatch(e.target.value.toUpperCase())}
              placeholder="BATCH-PRINT-01"
              className="mt-1 rounded-xl border border-slate-300 px-3 py-2 text-sm uppercase"
            />
          </div>

          <button
            type="button"
            disabled={generating}
            onClick={() => handleBulkGenerate(quantity)}
            className="rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
          >
            {generating ? "Generating..." : `Generate ${quantity} Stickers`}
          </button>
        </div>

        {progressText && (
          <p className="mt-3 text-xs font-semibold text-emerald-700">{progressText}</p>
        )}

        {/* Newly Generated Batch Download Box */}
        {recentBatch.length > 0 && (
          <div className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-emerald-950">
                  Batch Ready: {recentBatch[0]?.batch_code} ({recentBatch.length} stickers)
                </p>
                <p className="text-xs text-emerald-800">
                  Download your Print-Ready PDF Sticker Sheet (with QR + Serial + Scratch-Off PINs)
                  or CSV now. Only bcrypt hashes are saved in the database.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={pdfGenerating}
                  onClick={() => handleDownloadPrintPdf(recentBatch)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B1F3A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#132d52]"
                >
                  <FileText className="h-4 w-4 text-emerald-400" />
                  {pdfGenerating ? "Building PDF..." : "Download Print-Ready PDF Sheet"}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadBatchPinCsv}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  <Download className="h-4 w-4" /> Download Print-Batch PIN CSV
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Filter & Inventory List */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={searchQ}
                onChange={(e) => setSearchQ(e.target.value)}
                placeholder="Search Serial / QR ID / Batch..."
                className="rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-xs"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
            >
              <option value="all">All Statuses</option>
              <option value="available">Available</option>
              <option value="reserved">Reserved</option>
              <option value="sold">Sold</option>
              <option value="activated">Activated</option>
              <option value="blocked">Blocked</option>
              <option value="damaged">Damaged</option>
            </select>

            <select
              value={batchFilter}
              onChange={(e) => setBatchFilter(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
            >
              <option value="all">All Batches</option>
              {batches.map((b) => (
                <option key={b.batch_code} value={b.batch_code}>
                  {b.batch_code} ({b.cnt})
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={loadInventory}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </button>
        </div>

        {loading ? (
          <p className="mt-6 text-xs text-slate-500">Loading sticker inventory...</p>
        ) : items.length === 0 ? (
          <p className="mt-6 text-xs text-slate-500">
            No pre-printed stickers found yet. Use the Bulk Generator above to create a batch.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 uppercase text-slate-500">
                <tr>
                  <th className="py-3 pr-3">Serial / QR ID</th>
                  <th className="py-3 pr-3">Batch</th>
                  <th className="py-3 pr-3">Status</th>
                  <th className="py-3 pr-3">Assigned Order</th>
                  <th className="py-3 pr-3">Vehicle / Customer</th>
                  <th className="py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((item) => (
                  <tr key={item.id}>
                    <td className="py-3 pr-3">
                      <p className="font-mono font-bold text-[#0B1F3A]">{item.serial_number}</p>
                      <Link
                        href={`/e/${item.qr_uid}`}
                        target="_blank"
                        className="font-mono text-[11px] text-emerald-700 hover:underline"
                      >
                        {item.qr_uid}
                      </Link>
                      {item.replaced_by_qr_uid && (
                        <p className="text-[10px] text-amber-700">
                          Replaced by: {item.replaced_by_qr_uid}
                        </p>
                      )}
                    </td>
                    <td className="py-3 pr-3 font-mono text-[11px] text-slate-600">
                      {item.batch_code}
                    </td>
                    <td className="py-3 pr-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                          item.status === "available"
                            ? "bg-emerald-100 text-emerald-800"
                            : item.status === "activated"
                            ? "bg-[#0B1F3A] text-emerald-300"
                            : item.status === "reserved"
                            ? "bg-sky-100 text-sky-800"
                            : item.status === "sold"
                            ? "bg-indigo-100 text-indigo-800"
                            : item.status === "blocked"
                            ? "bg-red-100 text-red-700"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td className="py-3 pr-3">
                      {item.order_number ? (
                        <span className="font-mono font-semibold text-slate-700">
                          {item.order_number}
                        </span>
                      ) : (
                        <div className="flex items-center gap-1">
                          <select
                            value={assignOrderMap[item.id] || ""}
                            onChange={(e) =>
                              setAssignOrderMap((prev) => ({ ...prev, [item.id]: e.target.value }))
                            }
                            className="w-28 rounded-lg border border-slate-300 bg-white px-1.5 py-1 text-[11px]"
                          >
                            <option value="">Assign order...</option>
                            {orders.map((o) => (
                              <option key={o.id} value={String(o.id)}>
                                {o.order_number}
                              </option>
                            ))}
                          </select>
                          {assignOrderMap[item.id] && (
                            <button
                              type="button"
                              onClick={() =>
                                updateSticker(
                                  item.id,
                                  { assigned_order_id: Number(assignOrderMap[item.id]) },
                                  `Assigned ${item.serial_number} to order`
                                )
                              }
                              className="rounded-lg bg-[#0B1F3A] px-2 py-1 text-[11px] font-semibold text-white"
                            >
                              Link
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="py-3 pr-3">
                      {item.customer_name ? (
                        <div>
                          <p className="font-semibold text-slate-800">{item.customer_name}</p>
                          <p className="text-[11px] text-slate-500">
                            {item.model} ({item.registration_number})
                          </p>
                        </div>
                      ) : (
                        <span className="text-slate-400">Unclaimed</span>
                      )}
                    </td>
                    <td className="py-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {item.status !== "activated" && (
                          <select
                            value={item.status}
                            onChange={(e) =>
                              updateSticker(
                                item.id,
                                { status: e.target.value },
                                `Marked ${item.serial_number} as ${e.target.value}`
                              )
                            }
                            className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-[11px]"
                          >
                            <option value="available">Available</option>
                            <option value="reserved">Reserved</option>
                            <option value="sold">Sold</option>
                            <option value="blocked">Blocked</option>
                            <option value="damaged">Damaged</option>
                          </select>
                        )}

                        {item.status !== "blocked" && (
                          <button
                            type="button"
                            onClick={() =>
                              updateSticker(
                                item.id,
                                { status: "blocked" },
                                `Blocked sticker ${item.serial_number}`
                              )
                            }
                            className="inline-flex items-center gap-1 rounded-lg bg-red-50 px-2 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-100"
                          >
                            <ShieldBan className="h-3 w-3" /> Block
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => {
                            setReplaceTargetId(replaceTargetId === item.id ? null : item.id);
                            setReplaceWithUid("");
                          }}
                          className="rounded-lg border border-slate-300 px-2 py-1 text-[11px] font-semibold text-[#0B1F3A]"
                        >
                          Replace
                        </button>
                      </div>

                      {replaceTargetId === item.id && (
                        <div className="mt-2 flex items-center gap-1">
                          <input
                            type="text"
                            value={replaceWithUid}
                            onChange={(e) => setReplaceWithUid(e.target.value.toUpperCase())}
                            placeholder="New Available QR UID"
                            className="w-32 rounded-lg border border-slate-300 px-2 py-1 font-mono text-[11px] uppercase"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              updateSticker(
                                item.id,
                                { replace_with_qr_uid: replaceWithUid, status: "damaged" },
                                `Replaced ${item.qr_uid} with ${replaceWithUid}`
                              );
                              setReplaceTargetId(null);
                            }}
                            className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white"
                          >
                            Confirm
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
