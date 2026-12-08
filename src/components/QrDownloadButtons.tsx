"use client";

import QRCode from "qrcode";
import { jsPDF } from "jspdf";
import { Download, FileText } from "lucide-react";

interface QrDownloadButtonsProps {
  qrUid: string;
  qrUrl: string;
  vehicleModel: string;
  registrationNumber: string;
  compact?: boolean;
  disabled?: boolean;
}

export default function QrDownloadButtons({
  qrUid,
  qrUrl,
  vehicleModel,
  registrationNumber,
  compact = false,
  disabled = false,
}: QrDownloadButtonsProps) {
  async function handleDownloadPng() {
    if (disabled || !qrUrl) return;
    const dataUrl = await QRCode.toDataURL(qrUrl, {
      width: 900,
      margin: 2,
      errorCorrectionLevel: "H",
      color: { dark: "#0B1F3A", light: "#FFFFFF" },
    });

    const canvas = document.createElement("canvas");
    canvas.width = 760;
    canvas.height = 940;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Header bar
    ctx.fillStyle = "#0B1F3A";
    ctx.fillRect(0, 0, canvas.width, 185);

    ctx.fillStyle = "#10B981";
    ctx.font = "bold 40px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("MYSOS", canvas.width / 2, 62);

    ctx.fillStyle = "#E2E8F0";
    ctx.font = "bold 20px sans-serif";
    ctx.fillText("IN CASE OF EMERGENCY", canvas.width / 2, 108);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "bold 30px sans-serif";
    ctx.fillText("SCAN FOR FAMILY CONTACTS", canvas.width / 2, 152);

    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, 140, 215, 480, 480);

      ctx.fillStyle = "#0B1F3A";
      ctx.font = "bold 26px sans-serif";
      ctx.fillText(`${vehicleModel} • ${registrationNumber}`, canvas.width / 2, 745);

      // Subtle Powered by footer
      ctx.fillStyle = "#F1F5F9";
      ctx.fillRect(40, 795, canvas.width - 80, 95);

      ctx.fillStyle = "#475569";
      ctx.font = "600 18px sans-serif";
      ctx.fillText("Powered by MYSOS - 9408924916", canvas.width / 2, 838);

      ctx.fillStyle = "#059669";
      ctx.font = "600 15px sans-serif";
      ctx.fillText("No App Needed • Scan With Any Phone Camera", canvas.width / 2, 868);

      ctx.strokeStyle = "#CBD5E1";
      ctx.lineWidth = 6;
      ctx.strokeRect(3, 3, canvas.width - 6, canvas.height - 6);

      const link = document.createElement("a");
      link.download = `MYSOS-QR-${qrUid}.png`;
      link.href = canvas.toDataURL("image/png");
      document.body.appendChild(link);
      link.click();
      link.remove();
    };
    img.src = dataUrl;
  }

  async function handleDownloadPdf() {
    if (disabled || !qrUrl) return;
    const dataUrl = await QRCode.toDataURL(qrUrl, {
      width: 800,
      margin: 2,
      errorCorrectionLevel: "H",
      color: { dark: "#0B1F3A", light: "#FFFFFF" },
    });

    const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a5" });
    const pageW = doc.internal.pageSize.getWidth();

    // Outer card border
    doc.setDrawColor(11, 31, 58);
    doc.setLineWidth(1);
    doc.roundedRect(12, 12, pageW - 24, 178, 5, 5);

    // Header box
    doc.setFillColor(11, 31, 58);
    doc.roundedRect(12, 12, pageW - 24, 38, 5, 5, "F");
    doc.rect(12, 36, pageW - 24, 14, "F");

    doc.setTextColor(16, 185, 129);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.text("MYSOS", pageW / 2, 22, { align: "center" });

    doc.setTextColor(226, 232, 240);
    doc.setFontSize(9.5);
    doc.text("IN CASE OF EMERGENCY", pageW / 2, 30, { align: "center" });

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(13.5);
    doc.text("SCAN FOR FAMILY CONTACTS", pageW / 2, 42, { align: "center" });

    // QR Code image
    doc.addImage(dataUrl, "PNG", (pageW - 86) / 2, 58, 86, 86);

    // Vehicle info
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(11, 31, 58);
    doc.text(`${vehicleModel}  •  ${registrationNumber}`, pageW / 2, 156, { align: "center" });

    // Subtle Powered by footer
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(71, 85, 105);
    doc.text("Powered by MYSOS - 9408924916", pageW / 2, 171, { align: "center" });

    doc.setFontSize(8);
    doc.setTextColor(5, 150, 105);
    doc.text("No App Needed • Scan With Any Phone Camera", pageW / 2, 179, {
      align: "center",
    });

    doc.save(`MYSOS-QR-${qrUid}.pdf`);
  }

  return (
    <div className={`flex flex-wrap gap-2 ${compact ? "" : "mt-3"}`}>
      <button
        type="button"
        disabled={disabled}
        onClick={handleDownloadPng}
        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0B1F3A] px-3.5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#132d52] disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none"
      >
        <Download className="h-3.5 w-3.5 text-emerald-400" />
        Download PNG
      </button>
      <button
        type="button"
        disabled={disabled}
        onClick={handleDownloadPdf}
        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-[#0B1F3A] transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none"
      >
        <FileText className="h-3.5 w-3.5 text-emerald-600" />
        Download PDF
      </button>
    </div>
  );
}
