"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  CarFront,
  CheckCircle2,
  Eye,
  PhoneCall,
  Plus,
  ShieldCheck,
  Tag,
  Trash2,
  User,
  Wallet,
} from "lucide-react";
import { BLOOD_GROUPS, formatCurrencyINR, RELATIONSHIPS, VEHICLE_TYPES } from "@/lib/constants";
import type { PlanRecord } from "@/lib/public-data";

interface ContactDraft {
  name: string;
  relationship: string;
  mobile: string;
  priority: number;
  whatsapp_enabled: boolean;
}

export default function RegistrationForm({
  plans,
  initialPlanSlug,
  upiId,
  upiPayeeName,
}: {
  plans: PlanRecord[];
  initialPlanSlug?: string;
  upiId: string;
  upiPayeeName: string;
}) {
  const router = useRouter();
  const defaultSlug =
    plans.find((p) => p.slug === initialPlanSlug)?.slug ||
    plans.find((p) => p.slug === "premium")?.slug ||
    plans[0]?.slug ||
    "basic";

  const [selectedPlanSlug, setSelectedPlanSlug] = useState<string>(defaultSlug);
  const selectedPlan = useMemo(
    () => plans.find((p) => p.slug === selectedPlanSlug) || plans[0],
    [plans, selectedPlanSlug]
  );

  const maxContacts = selectedPlan?.max_contacts_per_vehicle ?? 5;

  const [account, setAccount] = useState({
    full_name: "",
    mobile: "",
    email: "",
    password: "",
    city: "",
    state: "",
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
    { name: "", relationship: "Father", mobile: "", priority: 2, whatsapp_enabled: true },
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

  const [paymentMethod, setPaymentMethod] = useState<"upi" | "cash">("upi");
  const [transactionRef, setTransactionRef] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discount_amount: number;
    final_amount: number;
  } | null>(null);
  const [couponMessage, setCouponMessage] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  function handlePlanChange(slug: string) {
    setSelectedPlanSlug(slug);
    setAppliedCoupon(null);
    setCouponMessage("");
    const nextPlan = plans.find((p) => p.slug === slug);
    const limit = nextPlan?.max_contacts_per_vehicle ?? 2;
    if (contacts.length > limit) {
      setContacts((prev) => prev.slice(0, limit));
    }
  }

  function addContactRow() {
    if (contacts.length >= maxContacts) return;
    setContacts((prev) => [
      ...prev,
      {
        name: "",
        relationship: RELATIONSHIPS[prev.length % RELATIONSHIPS.length],
        mobile: "",
        priority: prev.length + 1,
        whatsapp_enabled: true,
      },
    ]);
  }

  function removeContactRow(index: number) {
    if (contacts.length <= 1) return;
    setContacts((prev) =>
      prev
        .filter((_, idx) => idx !== index)
        .map((c, idx) => ({ ...c, priority: idx + 1 }))
    );
  }

  function updateContact(index: number, patch: Partial<ContactDraft>) {
    setContacts((prev) => prev.map((c, idx) => (idx === index ? { ...c, ...patch } : c)));
  }

  async function applyCoupon() {
    setCouponMessage("");
    if (!couponInput.trim()) return;
    try {
      const res = await fetch("/api/public/validate-coupon", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: couponInput.trim(), plan_slug: selectedPlanSlug }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAppliedCoupon(null);
        setCouponMessage(data.error || "Invalid coupon");
      } else {
        setAppliedCoupon({
          code: data.code,
          discount_amount: data.discount_amount,
          final_amount: data.final_amount,
        });
        setCouponMessage(`Applied ${data.code}: -${formatCurrencyINR(data.discount_amount)}`);
      }
    } catch {
      setCouponMessage("Failed to validate coupon");
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const nonEmptyContacts = contacts.filter(
        (c) => c.name.trim() || c.mobile.trim()
      );
      if (nonEmptyContacts.length === 0) {
        setError("Please add at least 1 emergency contact.");
        setSubmitting(false);
        return;
      }

      const payload = {
        ...account,
        ...vehicle,
        owner_name: vehicle.owner_name || account.full_name,
        plan_slug: selectedPlanSlug,
        payment_method: paymentMethod,
        transaction_ref: paymentMethod === "upi" ? transactionRef : "",
        coupon_code: appliedCoupon?.code || "",
        shipping_address: shippingAddress,
        contacts: nonEmptyContacts,
        visibility,
      };

      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Registration failed");
      } else {
        router.push("/dashboard");
        router.refresh();
      }
    } catch {
      setError("Network error while creating your account");
    } finally {
      setSubmitting(false);
    }
  }

  const finalPrice = appliedCoupon
    ? appliedCoupon.final_amount
    : selectedPlan?.price_inr ?? 299;

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm font-semibold text-red-700">
          {error}
        </div>
      )}

      {/* 1. Plan Selection */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-600">
          <ShieldCheck className="h-4 w-4" /> Step 1 • Choose Safety Plan
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {plans.map((p) => {
            const selected = p.slug === selectedPlanSlug;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => handlePlanChange(p.slug)}
                className={`rounded-2xl border p-4 text-left transition ${
                  selected
                    ? "border-emerald-600 bg-emerald-50/60 ring-2 ring-emerald-500/20"
                    : "border-slate-200 hover:border-slate-300"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#0B1F3A]">{p.name}</span>
                  <span className="text-lg font-extrabold text-emerald-700">
                    {formatCurrencyINR(p.price_inr)}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-600">
                  {p.max_vehicles} vehicle(s) • {p.max_contacts_per_vehicle} contacts/vehicle •{" "}
                  {p.sticker_count} sticker(s)
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. Customer Details */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-600">
          <User className="h-4 w-4" /> Step 2 • Customer Account Details
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700">Full Name *</label>
            <input
              type="text"
              required
              value={account.full_name}
              onChange={(e) => setAccount({ ...account, full_name: e.target.value })}
              placeholder="Rahul Sharma"
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Mobile Number *</label>
            <input
              type="tel"
              required
              value={account.mobile}
              onChange={(e) => setAccount({ ...account, mobile: e.target.value })}
              placeholder="9876543210"
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Email Address (Optional)
            </label>
            <input
              type="email"
              value={account.email}
              onChange={(e) => setAccount({ ...account, email: e.target.value })}
              placeholder="rahul@example.com"
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Password (min 8 chars) *
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={account.password}
              onChange={(e) => setAccount({ ...account, password: e.target.value })}
              placeholder="Create strong password"
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">City *</label>
            <input
              type="text"
              required
              value={account.city}
              onChange={(e) => setAccount({ ...account, city: e.target.value })}
              placeholder="Bengaluru"
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">State *</label>
            <input
              type="text"
              required
              value={account.state}
              onChange={(e) => setAccount({ ...account, state: e.target.value })}
              placeholder="Karnataka"
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500"
            />
          </div>
        </div>
      </section>

      {/* 3. Vehicle Details */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-600">
          <CarFront className="h-4 w-4" /> Step 3 • Vehicle Information
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Vehicle Owner Name *
            </label>
            <input
              type="text"
              required
              value={vehicle.owner_name}
              onChange={(e) => setVehicle({ ...vehicle, owner_name: e.target.value })}
              placeholder="Name displayed on emergency profile"
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Vehicle Registration Number *
            </label>
            <input
              type="text"
              required
              value={vehicle.registration_number}
              onChange={(e) =>
                setVehicle({ ...vehicle, registration_number: e.target.value.toUpperCase() })
              }
              placeholder="KA01AB1234"
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm uppercase outline-none focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Vehicle Model *</label>
            <input
              type="text"
              required
              value={vehicle.model}
              onChange={(e) => setVehicle({ ...vehicle, model: e.target.value })}
              placeholder="Hyundai Creta SX"
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Vehicle Type *</label>
            <select
              value={vehicle.vehicle_type}
              onChange={(e) => setVehicle({ ...vehicle, vehicle_type: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500"
            >
              {VEHICLE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Blood Group (Optional)
            </label>
            <select
              value={vehicle.blood_group}
              onChange={(e) => setVehicle({ ...vehicle, blood_group: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500"
            >
              <option value="">Prefer not to specify</option>
              {BLOOD_GROUPS.filter(Boolean).map((bg) => (
                <option key={bg} value={bg}>
                  {bg}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Emergency Instructions (Optional)
            </label>
            <input
              type="text"
              value={vehicle.emergency_instructions}
              onChange={(e) =>
                setVehicle({ ...vehicle, emergency_instructions: e.target.value })
              }
              placeholder="e.g., Diabetic / Call Priority 1 first"
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500"
            />
          </div>
        </div>
      </section>

      {/* 4. Emergency Contacts (1..5) */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-600">
              <PhoneCall className="h-4 w-4" /> Step 4 • Emergency Contacts (Up to {maxContacts})
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Add family members or friends ranked by priority (1 = called first).
            </p>
          </div>
          {contacts.length < maxContacts && (
            <button
              type="button"
              onClick={addContactRow}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-600 px-3.5 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
            >
              <Plus className="h-3.5 w-3.5" /> Add Contact ({contacts.length}/{maxContacts})
            </button>
          )}
        </div>

        <div className="mt-5 space-y-4">
          {contacts.map((c, idx) => (
            <div
              key={idx}
              className="grid gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-12 sm:items-end"
            >
              <div className="sm:col-span-3">
                <label className="block text-xs font-semibold text-slate-700">
                  Contact {idx + 1} Name *
                </label>
                <input
                  type="text"
                  required={idx === 0}
                  value={c.name}
                  onChange={(e) => updateContact(idx, { name: e.target.value })}
                  placeholder="Priya Sharma"
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700">Relationship</label>
                <select
                  value={c.relationship}
                  onChange={(e) => updateContact(idx, { relationship: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500"
                >
                  {RELATIONSHIPS.map((rel) => (
                    <option key={rel} value={rel}>
                      {rel}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-3">
                <label className="block text-xs font-semibold text-slate-700">
                  Mobile Number *
                </label>
                <input
                  type="tel"
                  required={idx === 0}
                  value={c.mobile}
                  onChange={(e) => updateContact(idx, { mobile: e.target.value })}
                  placeholder="9876543211"
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700">Priority</label>
                <select
                  value={c.priority}
                  onChange={(e) => updateContact(idx, { priority: Number(e.target.value) })}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500"
                >
                  {[1, 2, 3, 4, 5].map((p) => (
                    <option key={p} value={p}>
                      Priority {p}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-center justify-between gap-2 sm:col-span-2">
                <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={c.whatsapp_enabled}
                    onChange={(e) => updateContact(idx, { whatsapp_enabled: e.target.checked })}
                    className="h-4 w-4 rounded border-slate-300 text-emerald-600"
                  />
                  WhatsApp
                </label>
                {contacts.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeContactRow(idx)}
                    aria-label="Remove contact"
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 5. Privacy Visibility Settings */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-600">
          <Eye className="h-4 w-4" /> Step 5 • Public Profile Privacy Controls
        </div>
        <p className="mt-1 text-xs text-slate-500">
          Choose which fields are visible when someone scans your car&apos;s QR sticker. You can
          update these anytime.
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { key: "show_owner_name", label: "Show Owner Name" },
            { key: "show_vehicle_number", label: "Show Vehicle Reg Number" },
            { key: "show_city_state", label: "Show City & State" },
            { key: "show_blood_group", label: "Show Blood Group" },
            { key: "show_phone_numbers", label: "Show Direct Call Buttons" },
            { key: "mask_phone_digits", label: "Mask Displayed Digits (******3210)" },
            { key: "show_whatsapp_buttons", label: "Show WhatsApp Buttons" },
          ].map((item) => (
            <label
              key={item.key}
              className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-700 hover:bg-slate-50"
            >
              <input
                type="checkbox"
                checked={visibility[item.key as keyof typeof visibility]}
                onChange={(e) =>
                  setVisibility((prev) => ({ ...prev, [item.key]: e.target.checked }))
                }
                className="h-4 w-4 rounded border-slate-300 text-emerald-600"
              />
              <span>{item.label}</span>
            </label>
          ))}
        </div>
      </section>

      {/* 6. Manual Payment & Order Summary */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-600">
          <Wallet className="h-4 w-4" /> Step 6 • Manual Payment &amp; Order Confirmation
        </div>

        <div className="mt-5 grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setPaymentMethod("upi")}
                className={`rounded-2xl border p-4 text-left ${
                  paymentMethod === "upi"
                    ? "border-emerald-600 bg-emerald-50/70"
                    : "border-slate-200"
                }`}
              >
                <p className="text-sm font-bold text-[#0B1F3A]">Manual UPI Transfer</p>
                <p className="mt-0.5 text-xs text-slate-500">Pay via GPay / PhonePe / Paytm</p>
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod("cash")}
                className={`rounded-2xl border p-4 text-left ${
                  paymentMethod === "cash"
                    ? "border-emerald-600 bg-emerald-50/70"
                    : "border-slate-200"
                }`}
              >
                <p className="text-sm font-bold text-[#0B1F3A]">Cash / Offline Payment</p>
                <p className="mt-0.5 text-xs text-slate-500">Pay on collection / dealer cash</p>
              </button>
            </div>

            {paymentMethod === "upi" && (
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Payable To UPI ID
                </p>
                <p className="mt-1 font-mono text-base font-bold text-[#0B1F3A]">{upiId}</p>
                <p className="text-xs text-slate-600">Payee Name: {upiPayeeName}</p>
                <div className="mt-3">
                  <label className="block text-xs font-semibold text-slate-700">
                    UPI Transaction Reference / UTR (Optional now, can add later)
                  </label>
                  <input
                    type="text"
                    value={transactionRef}
                    onChange={(e) => setTransactionRef(e.target.value)}
                    placeholder="e.g., 432198765432"
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-emerald-500"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Sticker Delivery Address (Optional)
              </label>
              <input
                type="text"
                value={shippingAddress}
                onChange={(e) => setShippingAddress(e.target.value)}
                placeholder="Flat/House No, Street, Landmark, PIN Code"
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 lg:col-span-5">
            <h3 className="text-sm font-bold text-[#0B1F3A]">Order Summary</h3>

            <div className="mt-3 flex gap-2">
              <div className="relative flex-1">
                <Tag className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder="Coupon (try SAFE50)"
                  className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-3 text-xs uppercase outline-none focus:border-emerald-500"
                />
              </div>
              <button
                type="button"
                onClick={applyCoupon}
                className="rounded-xl bg-[#0B1F3A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#132d52]"
              >
                Apply
              </button>
            </div>
            {couponMessage && (
              <p
                className={`mt-1.5 text-xs font-medium ${
                  appliedCoupon ? "text-emerald-700" : "text-red-600"
                }`}
              >
                {couponMessage}
              </p>
            )}

            <div className="mt-4 space-y-2 border-t border-slate-200 pt-4 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>{selectedPlan?.name} Plan</span>
                <span>{formatCurrencyINR(selectedPlan?.price_inr ?? 299)}</span>
              </div>
              {appliedCoupon && (
                <div className="flex justify-between text-emerald-700">
                  <span>Discount ({appliedCoupon.code})</span>
                  <span>-{formatCurrencyINR(appliedCoupon.discount_amount)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-extrabold text-[#0B1F3A]">
                <span>Total Payable</span>
                <span>{formatCurrencyINR(finalPrice)}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3.5 text-sm font-semibold text-white shadow-md transition hover:bg-emerald-700 disabled:opacity-60"
            >
              <CheckCircle2 className="h-4 w-4" />
              {submitting ? "Creating Account & Order..." : "Complete Registration & Order"}
            </button>

            <p className="mt-3 text-center text-xs text-slate-500">
              Already registered?{" "}
              <Link href="/login" className="font-semibold text-emerald-700 hover:underline">
                Login here
              </Link>
            </p>
          </div>
        </div>
      </section>
    </form>
  );
}
