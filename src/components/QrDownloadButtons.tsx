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
}

export default function QrDownloadButtons({
  qrUid,
  qrUrl,
  vehicleModel,
  registrationNumber,
  compact = false,
}: QrDownloadButtonsProps) {
  async function handleDownloadPng() {
    const dataUrl = await QRCode.toDataURL(qrUrl, {
      width: 900,
      margin: 2,
      errorCorrectionLevel: "H",
      color: { dark: "#0B1F3A", light: "#FFFFFF" },
    });

    // Render branded sticker PNG onto an offscreen canvas
    const canvas = document.createElement("canvas");
    canvas.width = 760;
    canvas.height = 960;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Header bar
    ctx.fillStyle = "#0B1F3A";
    ctx.fillRect(0, 0, canvas.width, 160);

    ctx.fillStyle = "#10B981";
    ctx.font = "bold 24px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("IN CASE OF EMERGENCY", canvas.width / 2, 62);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "bold 36px sans-serif";
    ctx.fillText("SCAN FOR FAMILY CONTACTS", canvas.width / 2, 118);

    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, 130, 200, 500, 500);

      ctx.fillStyle = "#0B1F3A";
      ctx.font = "bold 30px monospace";
      ctx.fillText(`QR ID: ${qrUid}`, canvas.width / 2, 760);

      ctx.fillStyle = "#334155";
      ctx.font = "600 24px sans-serif";
      ctx.fillText(`${vehicleModel} • ${registrationNumber}`, canvas.width / 2, 815);

      ctx.fillStyle = "#059669";
      ctx.font = "bold 20px sans-serif";
      ctx.fillText("Smart Emergency QR • No App Needed", canvas.width / 2, 880);

      ctx.strokeStyle = "#CBD5E1";
      ctx.lineWidth = 6;
      ctx.strokeRect(3, 3, canvas.width - 6, canvas.height - 6);

      const link = document.createElement("a");
      link.download = `emergency-qr-${qrUid}.png`;
      link.href = canvas.toDataURL("image/png");
      document.body.appendChild(link);
      link.click();
      link.remove();
    };
    img.src = dataUrl;
  }

  async function handleDownloadPdf() {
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
    doc.roundedRect(12, 12, pageW - 24, 185, 5, 5);

    // Header box
    doc.setFillColor(11, 31, 58);
    doc.roundedRect(12, 12, pageW - 24, 34, 5, 5, "F");
    doc.rect(12, 34, pageW - 24, 12, "F");

    doc.setTextColor(16, 185, 129);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text("IN CASE OF EMERGENCY", pageW / 2, 24, { align: "center" });

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(15);
    doc.text("SCAN FOR FAMILY CONTACTS", pageW / 2, 37, { align: "center" });

    // QR Code image
    doc.addImage(dataUrl, "PNG", (pageW - 88) / 2, 56, 88, 88);

    // Vehicle & ID footer
    doc.setTextColor(11, 31, 58);
    doc.setFont("courier", "bold");
    doc.setFontSize(14);
    doc.text(`QR ID: ${qrUid}`, pageW / 2, 156, { align: "center" });

    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(51, 65, 85);
    doc.text(`${vehicleModel}  |  ${registrationNumber}`, pageW / 2, 166, { align: "center" });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(5, 150, 105);
    doc.text("Smart Emergency QR • Point phone camera to open emergency profile", pageW / 2, 178, {
      align: "center",
    });

    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(qrUrl, pageW / 2, 188, { align: "center" });

    doc.save(`emergency-qr-sticker-${qrUid}.pdf`);
  }

  return (
    <div className={`flex flex-wrap gap-2 ${compact ? "" : "mt-3"}`}>
      <button
        type="button"
        onClick={handleDownloadPng}
        className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B1F3A] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#132d52]"
      >
        <Download className="h-3.5 w-3.5 text-emerald-400" />
        Download PNG
      </button>
      <button
        type="button"
        onClick={handleDownloadPdf}
        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#0B1F3A] transition hover:bg-slate-50"
      >
        <FileText className="h-3.5 w-3.5 text-emerald-600" />
        Download PDF
      </button>
    </div>
  );
}
