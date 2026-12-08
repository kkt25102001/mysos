"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Droplets,
  Eye,
  EyeOff,
  Flag,
  MapPin,
  MessageCircle,
  PhoneCall,
  ShieldCheck,
  User,
} from "lucide-react";

interface PublicContact {
  name: string;
  relationship: string;
  priority: number;
  call_number: string | null;
  masked_number: string;
  whatsapp_enabled: boolean;
}

interface PublicProfileProps {
  qrUid: string;
  ownerName: string | null;
  vehicleModel: string;
  vehicleType: string;
  registrationNumber: string | null;
  city: string | null;
  state: string | null;
  bloodGroup: string | null;
  emergencyInstructions: string | null;
  defaultMaskDigits: boolean;
  showPhoneNumbers: boolean;
  contacts: PublicContact[];
  disclaimer: string;
}

function formatWhatsAppNumber(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

export default function PublicEmergencyClient(props: PublicProfileProps) {
  const [hideDigits, setHideDigits] = useState<boolean>(props.defaultMaskDigits);
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportForm, setReportForm] = useState({
    report_type: "damaged" as "damaged" | "incorrect" | "unresponsive" | "other",
    notes: "",
    reporter_contact: "",
  });
  const [reportSubmitting, setReportSubmitting] = useState(false);
  const [reportSuccess, setReportSuccess] = useState("");
  const [reportError, setReportError] = useState("");

  async function handleSubmitReport(e: React.FormEvent) {
    e.preventDefault();
    setReportError("");
    setReportSuccess("");
    setReportSubmitting(true);
    try {
      const res = await fetch(`/api/public/qr/${encodeURIComponent(props.qrUid)}/report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(reportForm),
      });
      const json = await res.json();
      if (!res.ok) {
        setReportError(json.error || "Failed to submit report");
      } else {
        setReportSuccess(json.message);
        setReportForm({ report_type: "damaged", notes: "", reporter_contact: "" });
      }
    } catch {
      setReportError("Network error submitting report");
    } finally {
      setReportSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-100 px-3 py-6 sm:px-4 sm:py-10">
      <div className="mx-auto max-w-lg space-y-4">
        {/* Emergency Header Card */}
        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-lg">
          <div className="bg-[#0B1F3A] px-4 py-4 text-white sm:px-5 sm:py-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <div className="overflow-hidden rounded-xl bg-white px-2 py-1 shadow-sm">
                  <img
                    src="/images/alert-ride-logo.jpg"
                    alt="AlertRide"
                    className="h-9 w-auto object-contain"
                  />
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-widest text-red-400">
                    AlertRide • Vehicle Emergency Profile
                  </p>
                  <h1 className="text-base font-extrabold leading-tight sm:text-lg">
                    In Case Of Emergency
                  </h1>
                </div>
              </div>
            </div>
          </div>

          {/* Vehicle & Owner Info */}
          <div className="space-y-3 p-5">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Vehicle Information
              </p>
              <p className="mt-1 text-lg font-extrabold text-[#0B1F3A]">{props.vehicleModel}</p>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                <span className="rounded-md bg-white px-2 py-0.5 font-semibold ring-1 ring-slate-200">
                  {props.vehicleType}
                </span>
                {props.registrationNumber && (
                  <span className="rounded-md bg-[#0B1F3A] px-2.5 py-0.5 font-mono font-bold text-white">
                    {props.registrationNumber}
                  </span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {props.ownerName && (
                <div className="flex items-center gap-2.5 rounded-2xl border border-slate-200 p-3">
                  <User className="h-4 w-4 shrink-0 text-[#0B1F3A]" />
                  <div>
                    <p className="text-[10px] font-bold uppercase text-slate-400">Owner</p>
                    <p className="text-sm font-semibold text-slate-800">{props.ownerName}</p>
                  </div>
                </div>
              )}

              {(props.city || props.state) && (
                <div className="flex items-center gap-2.5 rounded-2xl border border-slate-200 p-3">
                  <MapPin className="h-4 w-4 shrink-0 text-red-600" />
                  <div>
                    <p className="text-[10px] font-bold uppercase text-slate-400">Location</p>
                    <p className="text-sm font-semibold text-slate-800">
                      {[props.city, props.state].filter(Boolean).join(", ")}
                    </p>
                  </div>
                </div>
              )}

              {props.bloodGroup && (
                <div className="flex items-center gap-2.5 rounded-2xl border border-red-200 bg-red-50/70 p-3">
                  <Droplets className="h-4 w-4 shrink-0 text-red-600" />
                  <div>
                    <p className="text-[10px] font-bold uppercase text-red-500">Blood Group</p>
                    <p className="text-sm font-extrabold text-red-800">{props.bloodGroup}</p>
                  </div>
                </div>
              )}
            </div>

            {props.emergencyInstructions && (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
                  Important Emergency Instructions
                </p>
                <p className="mt-1 text-sm font-medium text-amber-950">
                  {props.emergencyInstructions}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Emergency Contacts Card */}
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-md">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold text-[#0B1F3A]">
                Family Emergency Contacts
              </h2>
              <p className="text-xs text-slate-500">Tap Call to dial immediately</p>
            </div>

            {props.showPhoneNumbers && !props.defaultMaskDigits && (
              <button
                type="button"
                onClick={() => setHideDigits((v) => !v)}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                {hideDigits ? (
                  <>
                    <Eye className="h-3.5 w-3.5" /> Show Numbers
                  </>
                ) : (
                  <>
                    <EyeOff className="h-3.5 w-3.5" /> Hide Numbers
                  </>
                )}
              </button>
            )}
          </div>

          <div className="mt-4 space-y-3">
            {props.contacts.map((c, idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4"
              >
                <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <span className="inline-block rounded-md bg-red-100 px-2 py-0.5 text-[10px] font-bold uppercase text-red-800">
                      Priority {c.priority}
                    </span>
                    <h3 className="mt-1 text-base font-bold text-[#0B1F3A]">{c.name}</h3>
                    <p className="text-xs font-medium text-slate-600">{c.relationship}</p>
                  </div>
                  <p className="font-mono text-sm font-bold text-slate-700">
                    {!props.showPhoneNumbers
                      ? "Private"
                      : hideDigits
                      ? c.masked_number
                      : c.call_number}
                  </p>
                </div>

                {props.showPhoneNumbers && c.call_number && (
                  <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <a
                      href={`tel:${c.call_number}`}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-xl bg-red-600 px-4 py-3 text-xs font-bold text-white shadow-sm hover:bg-red-700 ${
                        c.whatsapp_enabled ? "" : "sm:col-span-2"
                      }`}
                    >
                      <PhoneCall className="h-4 w-4" /> Call Now
                    </a>

                    {c.whatsapp_enabled && (
                      <a
                        href={`https://wa.me/${formatWhatsAppNumber(c.call_number)}?text=${encodeURIComponent(
                          `Emergency alert regarding vehicle (${props.vehicleModel}). Please respond urgently.`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0B1F3A] px-4 py-3 text-xs font-bold text-white hover:bg-[#132d52]"
                      >
                        <MessageCircle className="h-4 w-4 text-red-400" /> WhatsApp
                      </a>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* National Emergency Quick Numbers + Disclaimer */}
        <div className="rounded-3xl border border-amber-200 bg-amber-50 p-5 text-xs text-amber-950">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <div>
              <p className="font-bold uppercase tracking-wide text-amber-900">
                Emergency Disclaimer
              </p>
              <p className="mt-1 leading-relaxed">{props.disclaimer}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <a
                  href="tel:112"
                  className="rounded-lg bg-red-600 px-3 py-1.5 font-bold text-white"
                >
                  Dial 112 (Emergency)
                </a>
                <a
                  href="tel:108"
                  className="rounded-lg bg-white px-3 py-1.5 font-bold text-red-700 ring-1 ring-red-200"
                >
                  Dial 108 (Ambulance)
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Report Damaged / Incorrect QR */}
        <div className="text-center">
          <button
            type="button"
            onClick={() => setShowReportModal((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Flag className="h-3.5 w-3.5 text-red-500" /> Report Incorrect or Damaged QR
          </button>
        </div>

        {showReportModal && (
          <form
            onSubmit={handleSubmitReport}
            className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <h3 className="text-sm font-bold text-[#0B1F3A]">Report QR Issue ({props.qrUid})</h3>
            {reportSuccess && (
              <div className="mt-3 flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-xs font-semibold text-emerald-800">
                <CheckCircle2 className="h-4 w-4" /> {reportSuccess}
              </div>
            )}
            {reportError && (
              <div className="mt-3 rounded-xl bg-red-50 p-3 text-xs font-semibold text-red-700">
                {reportError}
              </div>
            )}
            <div className="mt-3 space-y-3">
              <select
                value={reportForm.report_type}
                onChange={(e) =>
                  setReportForm({
                    ...reportForm,
                    report_type: e.target.value as typeof reportForm.report_type,
                  })
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
              >
                <option value="damaged">Physical Sticker Damaged</option>
                <option value="incorrect">Incorrect Vehicle / Contact Info</option>
                <option value="unresponsive">Contacts Unreachable</option>
                <option value="other">Other Issue</option>
              </select>
              <textarea
                required
                rows={3}
                value={reportForm.notes}
                onChange={(e) => setReportForm({ ...reportForm, notes: e.target.value })}
                placeholder="Describe the issue..."
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
              <input
                type="text"
                value={reportForm.reporter_contact}
                onChange={(e) =>
                  setReportForm({ ...reportForm, reporter_contact: e.target.value })
                }
                placeholder="Your phone/email (optional)"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
              <button
                type="submit"
                disabled={reportSubmitting}
                className="w-full rounded-xl bg-[#0B1F3A] py-2.5 text-xs font-semibold text-white"
              >
                {reportSubmitting ? "Submitting..." : "Submit Report"}
              </button>
            </div>
          </form>
        )}

        <div className="pt-2 text-center">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-1.5 text-xs font-semibold text-[#0B1F3A] shadow-sm">
            <ShieldCheck className="h-3.5 w-3.5 text-red-600" />
            Powered by AlertRide - 9408924916
          </div>
        </div>
      </div>
    </div>
  );
}
