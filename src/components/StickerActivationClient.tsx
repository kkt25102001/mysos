"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  CarFront,
  CheckCircle2,
  KeyRound,
  PhoneCall,
  Plus,
  QrCode,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { BLOOD_GROUPS, RELATIONSHIPS, VEHICLE_TYPES } from "@/lib/constants";

interface ContactDraft {
  name: string;
  relationship: string;
  mobile: string;
  priority: number;
  whatsapp_enabled: boolean;
}

export default function StickerActivationClient({
  qrUid,
  serialNumber,
}: {
  qrUid: string;
  serialNumber: string;
}) {
  const router = useRouter();
  const [step, setStep] = useState<"pin" | "register" | "done">("pin");
  const [pin, setPin] = useState("");
  const [activationToken, setActivationToken] = useState("");
  const [mode, setMode] = useState<"new" | "existing">("new");

  const [account, setAccount] = useState({
    full_name: "",
    mobile: "",
    email: "",
    password: "",
    city: "",
    state: "",
  });

  const [existingLogin, setExistingLogin] = useState({
    login_identifier: "",
    login_password: "",
  });

  const [vehicle, setVehicle] = useState({
    owner_name: "",
    registration_number: "",
    model: "",
    vehicle_type: VEHICLE_TYPES[0] as string,
    blood_group: "",
    emergency_instructions: "",
  });

  const [contacts, setContacts] = useState<ContactDraft[]>([
    { name: "", relationship: "Spouse", mobile: "", priority: 1, whatsapp_enabled: true },
  ]);

  const [visibility, setVisibility] = useState({
    show_owner_name: true,
    show_vehicle_number: true,
    show_phone_numbers: true,
    mask_phone_digits: false,
    show_whatsapp_buttons: true,
    show_blood_group: true,
    show_city_state: true,
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleVerifyPin(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch(`/api/public/qr/${encodeURIComponent(qrUid)}/verify-pin`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Invalid activation PIN");
      } else {
        setActivationToken(json.activation_token);
        setStep("register");
      }
    } catch {
      setError("Network error verifying PIN");
    } finally {
      setLoading(false);
    }
  }

  async function handleActivate(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const payload = {
        activation_token: activationToken,
        mode,
        ...(mode === "new" ? account : existingLogin),
        ...vehicle,
        owner_name: vehicle.owner_name || account.full_name || "Vehicle Owner",
        contacts,
        visibility,
      };

      const res = await fetch(`/api/public/qr/${encodeURIComponent(qrUid)}/activate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Activation failed");
      } else {
        setStep("done");
        router.refresh();
      }
    } catch {
      setError("Network error activating sticker");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-10">
      <div className="mx-auto max-w-2xl">
        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-lg">
          {/* Header */}
          <div className="bg-[#0B1F3A] px-6 py-6 text-white">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="overflow-hidden rounded-xl bg-white px-2 py-1 shadow-sm">
                  <img
                    src="/images/alert-ride-logo.jpg"
                    alt="AlertRide"
                    className="h-9 w-auto object-contain"
                  />
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-red-400">
                    AlertRide Sticker Activation
                  </p>
                  <h1 className="text-xl font-extrabold">Activate Your Vehicle Sticker</h1>
                </div>
              </div>
              <div className="text-right font-mono text-xs text-slate-300">
                <p>ID: {qrUid}</p>
                <p className="text-red-300">{serialNumber}</p>
              </div>
            </div>
          </div>

          <div className="p-6 sm:p-8">
            {error && (
              <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
                {error}
              </div>
            )}

            {/* STEP 1: SCRATCH-OFF PIN VERIFICATION */}
            {step === "pin" && (
              <form onSubmit={handleVerifyPin} className="space-y-5">
                <div className="rounded-2xl border border-red-200 bg-red-50/70 p-4 text-sm text-[#0B1F3A]">
                  <p className="font-bold">Scratch off the security label on your physical sticker</p>
                  <p className="mt-1 text-xs text-slate-700">
                    Enter the unique 8-character Activation PIN revealed under the scratch-off box to
                    connect this permanent QR sticker to your car.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                    Activation PIN *
                  </label>
                  <div className="relative mt-1.5">
                    <KeyRound className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      required
                      value={pin}
                      onChange={(e) => setPin(e.target.value.toUpperCase())}
                      placeholder="Enter 8-character PIN"
                      className="w-full rounded-xl border border-slate-300 py-2.5 pl-10 pr-4 font-mono text-base font-bold uppercase tracking-widest outline-none focus:border-red-600"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-3.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                >
                  <ShieldCheck className="h-4 w-4" />
                  {loading ? "Verifying PIN..." : "Verify PIN & Continue"}
                </button>
              </form>
            )}

            {/* STEP 2: VEHICLE & EMERGENCY CONTACT REGISTRATION */}
            {step === "register" && (
              <form onSubmit={handleActivate} className="space-y-6">
                <div className="flex items-center justify-between rounded-xl bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800">
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4" /> Activation PIN Verified
                  </span>
                  <span className="font-mono">{serialNumber}</span>
                </div>

                {/* Mode Switch */}
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setMode("new")}
                    className={`rounded-xl border p-3 text-left text-xs font-semibold ${
                      mode === "new"
                        ? "border-red-600 bg-red-50 text-[#0B1F3A]"
                        : "border-slate-200 text-slate-600"
                    }`}
                  >
                    New Customer Registration
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode("existing")}
                    className={`rounded-xl border p-3 text-left text-xs font-semibold ${
                      mode === "existing"
                        ? "border-red-600 bg-red-50 text-[#0B1F3A]"
                        : "border-slate-200 text-slate-600"
                    }`}
                  >
                    Link to Existing Account
                  </button>
                </div>

                {mode === "new" ? (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input
                      required
                      placeholder="Full Name *"
                      value={account.full_name}
                      onChange={(e) => setAccount({ ...account, full_name: e.target.value })}
                      className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                    <input
                      required
                      placeholder="Mobile Number *"
                      value={account.mobile}
                      onChange={(e) => setAccount({ ...account, mobile: e.target.value })}
                      className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                    <input
                      type="email"
                      placeholder="Email (Optional)"
                      value={account.email}
                      onChange={(e) => setAccount({ ...account, email: e.target.value })}
                      className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                    <input
                      required
                      type="password"
                      minLength={8}
                      placeholder="Password (min 8 chars) *"
                      value={account.password}
                      onChange={(e) => setAccount({ ...account, password: e.target.value })}
                      className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                    <input
                      required
                      placeholder="City *"
                      value={account.city}
                      onChange={(e) => setAccount({ ...account, city: e.target.value })}
                      className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                    <input
                      required
                      placeholder="State *"
                      value={account.state}
                      onChange={(e) => setAccount({ ...account, state: e.target.value })}
                      className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input
                      required
                      placeholder="Registered Mobile or Email *"
                      value={existingLogin.login_identifier}
                      onChange={(e) =>
                        setExistingLogin({ ...existingLogin, login_identifier: e.target.value })
                      }
                      className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                    <input
                      required
                      type="password"
                      placeholder="Account Password *"
                      value={existingLogin.login_password}
                      onChange={(e) =>
                        setExistingLogin({ ...existingLogin, login_password: e.target.value })
                      }
                      className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                )}

                {/* Vehicle Details */}
                <div className="space-y-3 border-t border-slate-200 pt-5">
                  <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0B1F3A]">
                    <CarFront className="h-4 w-4 text-emerald-600" /> Vehicle Details
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input
                      required
                      placeholder="Vehicle Owner Name *"
                      value={vehicle.owner_name}
                      onChange={(e) => setVehicle({ ...vehicle, owner_name: e.target.value })}
                      className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                    <input
                      required
                      placeholder="Registration No (e.g. KA01AB1234) *"
                      value={vehicle.registration_number}
                      onChange={(e) =>
                        setVehicle({
                          ...vehicle,
                          registration_number: e.target.value.toUpperCase(),
                        })
                      }
                      className="rounded-xl border border-slate-300 px-3 py-2 text-sm uppercase"
                    />
                    <input
                      required
                      placeholder="Vehicle Model *"
                      value={vehicle.model}
                      onChange={(e) => setVehicle({ ...vehicle, model: e.target.value })}
                      className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                    <select
                      value={vehicle.vehicle_type}
                      onChange={(e) => setVehicle({ ...vehicle, vehicle_type: e.target.value })}
                      className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                    >
                      {VEHICLE_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                    <select
                      value={vehicle.blood_group}
                      onChange={(e) => setVehicle({ ...vehicle, blood_group: e.target.value })}
                      className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                    >
                      <option value="">Blood Group (Optional)</option>
                      {BLOOD_GROUPS.filter(Boolean).map((bg) => (
                        <option key={bg} value={bg}>
                          {bg}
                        </option>
                      ))}
                    </select>
                    <input
                      placeholder="Emergency Instructions (Optional)"
                      value={vehicle.emergency_instructions}
                      onChange={(e) =>
                        setVehicle({ ...vehicle, emergency_instructions: e.target.value })
                      }
                      className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                {/* Emergency Contacts */}
                <div className="space-y-3 border-t border-slate-200 pt-5">
                  <div className="flex items-center justify-between">
                    <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0B1F3A]">
                      <PhoneCall className="h-4 w-4 text-red-600" /> Emergency Contacts (Up to 2)
                    </p>
                    {contacts.length < 2 && (
                      <button
                        type="button"
                        onClick={() =>
                          setContacts((prev) => [
                            ...prev,
                            {
                              name: "",
                              relationship: "Father",
                              mobile: "",
                              priority: prev.length + 1,
                              whatsapp_enabled: true,
                            },
                          ])
                        }
                        className="inline-flex items-center gap-1 rounded-lg bg-[#0B1F3A] px-2.5 py-1 text-xs font-semibold text-white"
                      >
                        <Plus className="h-3.5 w-3.5" /> Add Contact
                      </button>
                    )}
                  </div>

                  {contacts.map((c, idx) => (
                    <div key={idx} className="grid gap-2 sm:grid-cols-12 sm:items-center">
                      <input
                        required
                        placeholder="Contact Name"
                        value={c.name}
                        onChange={(e) =>
                          setContacts((prev) =>
                            prev.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x))
                          )
                        }
                        className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs sm:col-span-4"
                      />
                      <select
                        value={c.relationship}
                        onChange={(e) =>
                          setContacts((prev) =>
                            prev.map((x, i) =>
                              i === idx ? { ...x, relationship: e.target.value } : x
                            )
                          )
                        }
                        className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs sm:col-span-3"
                      >
                        {RELATIONSHIPS.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                      <input
                        required
                        placeholder="Mobile"
                        value={c.mobile}
                        onChange={(e) =>
                          setContacts((prev) =>
                            prev.map((x, i) => (i === idx ? { ...x, mobile: e.target.value } : x))
                          )
                        }
                        className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs sm:col-span-3"
                      />
                      <div className="flex items-center justify-between sm:col-span-2">
                        <span className="text-xs font-semibold text-slate-500">
                          {c.priority === 1 ? "Primary" : c.priority === 2 ? "Secondary" : `#${c.priority}`}
                        </span>
                        {contacts.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setContacts((prev) =>
                                prev
                                  .filter((_, i) => i !== idx)
                                  .map((item, n) => ({ ...item, priority: n + 1 }))
                              )
                            }
                            className="text-red-500"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Visibility */}
                <div className="grid gap-2 border-t border-slate-200 pt-4 sm:grid-cols-2">
                  {(
                    [
                      ["show_owner_name", "Show Owner Name"],
                      ["show_vehicle_number", "Show Vehicle Reg No"],
                      ["mask_phone_digits", "Mask Displayed Digits"],
                      ["show_whatsapp_buttons", "Show WhatsApp Buttons"],
                    ] as const
                  ).map(([key, label]) => (
                    <label key={key} className="flex items-center gap-2 text-xs text-slate-700">
                      <input
                        type="checkbox"
                        checked={visibility[key]}
                        onChange={(e) =>
                          setVisibility((prev) => ({ ...prev, [key]: e.target.checked }))
                        }
                      />
                      {label}
                    </label>
                  ))}
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-3.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {loading ? "Activating Sticker..." : "Activate QR Sticker Now"}
                </button>
              </form>
            )}

            {/* STEP 3: ACTIVATION COMPLETE */}
            {step === "done" && (
              <div className="space-y-4 text-center">
                <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-600" />
                <h2 className="text-2xl font-extrabold text-[#0B1F3A]">
                  QR Sticker Activated!
                </h2>
                <p className="text-sm text-slate-600">
                  Sticker <span className="font-mono font-bold">{serialNumber}</span> ({qrUid}) is
                  now permanently linked to your vehicle and live for emergency scanning.
                </p>
                <div className="flex flex-wrap justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => window.location.reload()}
                    className="rounded-xl bg-red-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-red-700"
                  >
                    Open Live Emergency Profile
                  </button>
                  <Link
                    href="/dashboard"
                    className="rounded-xl bg-[#0B1F3A] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#132d52]"
                  >
                    Go to Customer Dashboard
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
