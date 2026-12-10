"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  CarFront,
  CheckCircle2,
  ExternalLink,
  LogOut,
  PhoneCall,
  Plus,
  QrCode,
  Settings,
  ShieldAlert,
  ShoppingBag,
  Trash2,
} from "lucide-react";
import QrDownloadButtons from "@/components/QrDownloadButtons";
import {
  BLOOD_GROUPS,
  formatCurrencyINR,
  ORDER_STATUS_LABELS,
  RELATIONSHIPS,
  VEHICLE_TYPES,
} from "@/lib/constants";

interface ContactItem {
  id?: number;
  name: string;
  relationship: string;
  mobile: string;
  priority: number;
  whatsapp_enabled: boolean | number;
}

interface VehicleItem {
  id: number;
  owner_name: string;
  registration_number: string;
  model: string;
  vehicle_type: string;
  blood_group: string | null;
  emergency_instructions: string | null;
  contacts: ContactItem[];
  qr: {
    id: number;
    qr_uid: string | null;
    status: string;
    qr_url: string;
    qr_data_url: string;
    activated_at: string | null;
  } | null;
}

interface DashboardPayload {
  user: {
    id: number;
    full_name: string;
    mobile: string;
    email: string | null;
    city: string;
    state: string;
  };
  csrf_token: string;
  entitlement: {
    plan: {
      slug: string;
      name: string;
      price_inr: number;
      max_vehicles: number;
      max_contacts_per_vehicle: number;
      sticker_count: number;
    };
    isPaymentVerified: boolean;
    latestOrderStatus: string;
  } | null;
  settings: {
    show_owner_name: number;
    show_vehicle_number: number;
    show_phone_numbers: number;
    mask_phone_digits: number;
    show_whatsapp_buttons: number;
    show_blood_group: number;
    show_city_state: number;
  };
  vehicles: VehicleItem[];
  orders: Array<{
    id: number;
    order_number: string;
    plan_name: string;
    plan_slug: string;
    total_amount: number;
    payment_method: string;
    order_status: string;
    payment_status: string;
    transaction_ref: string | null;
    created_at: string;
  }>;
  scanLogs: Array<{
    id: number;
    qr_uid: string;
    registration_number: string;
    model: string;
    scanned_at: string;
    device_type: string;
    user_agent_summary: string;
  }>;
  availablePlans: Array<{
    id: number;
    slug: string;
    name: string;
    price_inr: number;
    max_vehicles: number;
    max_contacts_per_vehicle: number;
  }>;
  paymentConfig: {
    upi_id?: string;
    upi_payee_name?: string;
  };
}

type Tab = "overview" | "vehicles" | "orders" | "scans" | "profile";

export default function CustomerDashboardClient() {
  const router = useRouter();
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>("overview");
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Add Vehicle modal/drawer state
  const [showAddVehicle, setShowAddVehicle] = useState(false);
  const [newVehicle, setNewVehicle] = useState({
    owner_name: "",
    registration_number: "",
    model: "",
    vehicle_type: VEHICLE_TYPES[0] as string,
    blood_group: "",
    emergency_instructions: "",
  });

  // Edit vehicle & contacts state
  const [editingVehicleId, setEditingVehicleId] = useState<number | null>(null);
  const [editVehicleForm, setEditVehicleForm] = useState({
    owner_name: "",
    registration_number: "",
    model: "",
    vehicle_type: VEHICLE_TYPES[0] as string,
    blood_group: "",
    emergency_instructions: "",
  });

  const [editingContactsVehicleId, setEditingContactsVehicleId] = useState<number | null>(null);
  const [contactDrafts, setContactDrafts] = useState<ContactItem[]>([]);

  // Profile & visibility state
  const [profileForm, setProfileForm] = useState({
    full_name: "",
    city: "",
    state: "",
    email: "",
    show_owner_name: true,
    show_vehicle_number: true,
    show_phone_numbers: true,
    mask_phone_digits: false,
    show_whatsapp_buttons: true,
    show_blood_group: true,
    show_city_state: true,
  });

  const [passwordForm, setPasswordForm] = useState({
    current_password: "",
    new_password: "",
  });

  const [txRefs, setTxRefs] = useState<Record<number, string>>({});

  const loadDashboard = useCallback(async () => {
    try {
      const res = await fetch("/api/customer/dashboard", { cache: "no-store" });
      if (res.status === 401) {
        router.replace("/login");
        return;
      }
      const json: DashboardPayload = await res.json();
      setData(json);
      setProfileForm({
        full_name: json.user.full_name,
        city: json.user.city,
        state: json.user.state,
        email: json.user.email || "",
        show_owner_name: Boolean(json.settings?.show_owner_name ?? 1),
        show_vehicle_number: Boolean(json.settings?.show_vehicle_number ?? 1),
        show_phone_numbers: Boolean(json.settings?.show_phone_numbers ?? 1),
        mask_phone_digits: Boolean(json.settings?.mask_phone_digits ?? 0),
        show_whatsapp_buttons: Boolean(json.settings?.show_whatsapp_buttons ?? 1),
        show_blood_group: Boolean(json.settings?.show_blood_group ?? 1),
        show_city_state: Boolean(json.settings?.show_city_state ?? 1),
      });
    } catch {
      setToast({ type: "err", text: "Failed to load dashboard data" });
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  function notify(type: "ok" | "err", text: string) {
    setToast({ type, text });
    setTimeout(() => setToast(null), 5000);
  }

  async function apiMutate(url: string, method: string, body?: unknown) {
    if (!data) return null;
    const res = await fetch(url, {
      method,
      headers: {
        "Content-Type": "application/json",
        "x-csrf-token": data.csrf_token,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(json.error || "Request failed");
    }
    return json;
  }

  async function handleLogout() {
    try {
      await apiMutate("/api/auth/logout", "POST");
    } finally {
      router.push("/login");
      router.refresh();
    }
  }

  async function handleAddVehicle(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiMutate("/api/customer/vehicles", "POST", newVehicle);
      setShowAddVehicle(false);
      setNewVehicle({
        owner_name: "",
        registration_number: "",
        model: "",
        vehicle_type: VEHICLE_TYPES[0],
        blood_group: "",
        emergency_instructions: "",
      });
      notify("ok", "Vehicle added and QR profile created!");
      await loadDashboard();
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Failed to add vehicle");
    }
  }

  async function handleSaveVehicle(vehicleId: number) {
    try {
      await apiMutate(`/api/customer/vehicles/${vehicleId}`, "PUT", editVehicleForm);
      setEditingVehicleId(null);
      notify("ok", "Vehicle details updated. Your QR URL remains unchanged.");
      await loadDashboard();
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Failed to update vehicle");
    }
  }

  async function handleDeleteVehicle(vehicleId: number) {
    if (!confirm("Remove this vehicle and its QR code?")) return;
    try {
      await apiMutate(`/api/customer/vehicles/${vehicleId}`, "DELETE");
      notify("ok", "Vehicle removed.");
      await loadDashboard();
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Failed to remove vehicle");
    }
  }

  function startEditContacts(v: VehicleItem) {
    setEditingContactsVehicleId(v.id);
    setContactDrafts(
      v.contacts.length > 0
        ? v.contacts.map((c) => ({
            ...c,
            whatsapp_enabled: Boolean(c.whatsapp_enabled),
          }))
        : [{ name: "", relationship: "Spouse", mobile: "", priority: 1, whatsapp_enabled: true }]
    );
  }

  async function handleSaveContacts(vehicleId: number) {
    try {
      const cleaned = contactDrafts.map((c) => ({
        name: c.name,
        relationship: c.relationship,
        mobile: c.mobile,
        priority: Number(c.priority),
        whatsapp_enabled: Boolean(c.whatsapp_enabled),
      }));
      await apiMutate(`/api/customer/vehicles/${vehicleId}/contacts`, "PUT", {
        contacts: cleaned,
      });
      setEditingContactsVehicleId(null);
      notify("ok", "Emergency contacts updated! Scanned QR profiles reflect changes instantly.");
      await loadDashboard();
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Failed to save contacts");
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiMutate("/api/customer/profile", "PUT", {
        full_name: profileForm.full_name,
        city: profileForm.city,
        state: profileForm.state,
        email: profileForm.email,
        visibility: {
          show_owner_name: profileForm.show_owner_name,
          show_vehicle_number: profileForm.show_vehicle_number,
          show_phone_numbers: profileForm.show_phone_numbers,
          mask_phone_digits: profileForm.mask_phone_digits,
          show_whatsapp_buttons: profileForm.show_whatsapp_buttons,
          show_blood_group: profileForm.show_blood_group,
          show_city_state: profileForm.show_city_state,
        },
      });
      notify("ok", "Profile & public visibility settings saved.");
      await loadDashboard();
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Failed to save profile");
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiMutate("/api/customer/password", "POST", passwordForm);
      setPasswordForm({ current_password: "", new_password: "" });
      notify("ok", "Password changed successfully.");
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Failed to change password");
    }
  }

  async function handleDeleteAccount() {
    if (
      !confirm(
        "Permanently delete your account, all vehicles, emergency contacts, and QR codes? This cannot be undone."
      )
    ) {
      return;
    }
    try {
      await apiMutate("/api/customer/account", "DELETE");
      router.push("/");
      router.refresh();
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Failed to delete account");
    }
  }

  async function handleSubmitTxRef(orderId: number) {
    const ref = (txRefs[orderId] || "").trim();
    if (!ref) return;
    try {
      await apiMutate(`/api/customer/orders/${orderId}/payment-ref`, "POST", {
        transaction_ref: ref,
      });
      notify("ok", "UPI transaction reference submitted for admin verification.");
      await loadDashboard();
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Failed to submit reference");
    }
  }

  async function handleUpgradePlan(planSlug: string) {
    try {
      await apiMutate("/api/customer/orders/upgrade", "POST", {
        plan_slug: planSlug,
        payment_method: "upi",
      });
      notify("ok", "Upgrade order placed! Submit your UPI reference in Orders for activation.");
      setTab("orders");
      await loadDashboard();
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Failed to create upgrade order");
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-600">
        Loading your AlertRide dashboard...
      </div>
    );
  }

  if (!data) return null;

  const maxVehicles = data.entitlement?.plan.max_vehicles ?? 1;
  const maxContacts = data.entitlement?.plan.max_contacts_per_vehicle ?? 2;
  const activeQrs = data.vehicles.filter((v) => v.qr?.status === "active").length;

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Top Bar */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Link href="/" className="shrink-0">
              <img
                src="/images/alert-ride-logo.jpg"
                alt="AlertRide"
                className="h-11 w-auto rounded-lg object-contain"
              />
            </Link>
            <div>
              <h1 className="text-base font-bold text-[#0B1F3A]">
                Welcome, {data.user.full_name}
              </h1>
              <p className="text-xs text-slate-500">
                {data.user.city}, {data.user.state} • Plan:{" "}
                <span className="font-semibold text-red-600">
                  {data.entitlement?.plan.name || "AlertRide SMART QR"}
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Public Site
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <LogOut className="h-3.5 w-3.5" /> Logout
            </button>
          </div>
        </div>

        {/* Nav Tabs */}
        <div className="mx-auto flex max-w-7xl gap-2 overflow-x-auto px-4 pb-3 sm:px-6 lg:px-8">
          {(
            [
              { id: "overview", label: "Overview & QR", icon: QrCode },
              { id: "vehicles", label: "Vehicles & Contacts", icon: CarFront },
              { id: "orders", label: "Orders & Payments", icon: ShoppingBag },
              { id: "scans", label: "Scan History", icon: Activity },
              { id: "profile", label: "Profile & Privacy", icon: Settings },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                tab === item.id
                  ? "bg-[#0B1F3A] text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              <item.icon className="h-3.5 w-3.5" />
              {item.label}
            </button>
          ))}
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {toast && (
          <div
            className={`mb-6 rounded-2xl border px-4 py-3 text-sm font-semibold ${
              toast.type === "ok"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-red-200 bg-red-50 text-red-700"
            }`}
          >
            {toast.text}
          </div>
        )}

        {/* OVERVIEW TAB */}
        {tab === "overview" && (
          <div className="space-y-8">
            {/* KPI Cards */}
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <p className="text-xs font-semibold uppercase text-slate-500">Current Plan</p>
                <p className="mt-1 text-2xl font-extrabold text-[#0B1F3A]">
                  {data.entitlement?.plan.name}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Max {maxVehicles} vehicle(s) • {maxContacts} contacts/vehicle
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <p className="text-xs font-semibold uppercase text-slate-500">Active QR Codes</p>
                <p className="mt-1 text-2xl font-extrabold text-emerald-600">{activeQrs}</p>
                <p className="mt-1 text-xs text-slate-500">
                  Out of {data.vehicles.length} registered vehicle(s)
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <p className="text-xs font-semibold uppercase text-slate-500">Vehicle Slots Used</p>
                <p className="mt-1 text-2xl font-extrabold text-[#0B1F3A]">
                  {data.vehicles.length} / {maxVehicles}
                </p>
                <p className="mt-1 text-xs text-slate-500">Based on your purchased plan</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <p className="text-xs font-semibold uppercase text-slate-500">Total QR Scans</p>
                <p className="mt-1 text-2xl font-extrabold text-[#0B1F3A]">
                  {data.scanLogs.length}
                </p>
                <p className="mt-1 text-xs text-slate-500">Logged in scan notifications</p>
              </div>
            </div>

            {!data.entitlement?.isPaymentVerified && (
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-200 bg-amber-50 p-5">
                <div className="flex items-start gap-3">
                  <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                  <div>
                    <p className="text-sm font-bold text-amber-900">
                      QR Activation Pending Payment Verification
                    </p>
                    <p className="mt-0.5 text-xs text-amber-800">
                      Pay {formatCurrencyINR(data.orders[0]?.total_amount ?? 349)} via UPI QR to{" "}
                      <span className="font-mono font-bold">{data.paymentConfig.upi_id}</span> and
                      submit your UTR reference in the Orders tab so our admin can unlock your QR.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setTab("orders")}
                  className="rounded-xl bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700"
                >
                  Submit Payment Ref
                </button>
              </div>
            )}

            {/* QR Cards */}
            <div className="grid gap-6 lg:grid-cols-2">
              {data.vehicles.map((v) => (
                <div
                  key={v.id}
                  className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        {v.vehicle_type}
                      </span>
                      <h2 className="text-lg font-extrabold text-[#0B1F3A]">
                        {v.model} • {v.registration_number}
                      </h2>
                      <p className="text-xs text-slate-600">Owner: {v.owner_name}</p>
                    </div>
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-bold uppercase ${
                        v.qr?.status === "active"
                          ? "bg-emerald-100 text-emerald-800"
                          : v.qr?.status === "pending"
                          ? "bg-amber-100 text-amber-800"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {v.qr?.status || "pending"}
                    </span>
                  </div>

                  {data.entitlement?.isPaymentVerified && v.qr && v.qr.status === "active" && v.qr.qr_uid ? (
                    <div className="mt-5 flex flex-col gap-5 border-t border-slate-100 pt-5 sm:flex-row sm:items-center">
                      <div className="mx-auto shrink-0 rounded-2xl border border-slate-200 bg-white p-2.5 sm:mx-0">
                        <img
                          src={v.qr.qr_data_url}
                          alt="Vehicle Emergency QR"
                          className="h-40 w-40 sm:h-36 sm:w-36"
                        />
                      </div>
                      <div className="flex-1 text-center sm:text-left">
                        <p className="text-sm font-bold text-[#0B1F3A]">
                          Active AlertRide Emergency Card
                        </p>
                        <p className="mt-1 break-all text-xs text-slate-500">{v.qr.qr_url}</p>

                        <QrDownloadButtons
                          qrUid={v.qr.qr_uid}
                          qrUrl={v.qr.qr_url}
                          vehicleModel={v.model}
                          registrationNumber={v.registration_number}
                        />

                        <div className="mt-3 flex flex-wrap justify-center gap-3 sm:justify-start">
                          <Link
                            href={`/e/${v.qr.qr_uid}`}
                            target="_blank"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:underline"
                          >
                            Preview Public Emergency Page <ExternalLink className="h-3 w-3" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => {
                              setTab("vehicles");
                              startEditContacts(v);
                            }}
                            className="text-xs font-semibold text-[#0B1F3A] hover:underline"
                          >
                            Edit Contacts ({v.contacts.length})
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
                      <p className="text-sm font-bold text-amber-950">
                        {v.qr?.status === "inactive"
                          ? "QR Code Temporarily Deactivated"
                          : "QR Code Locked — Waiting for Payment Verification"}
                      </p>
                      <p className="mt-1 text-xs text-amber-800">
                        {v.qr?.status === "inactive"
                          ? "Please contact AlertRide support at 9408924916 for reactivation."
                          : "Once Admin verifies your UPI payment, your AlertRide QR code will appear here and download buttons will be enabled."}
                      </p>

                      <QrDownloadButtons
                        qrUid="locked"
                        qrUrl=""
                        vehicleModel={v.model}
                        registrationNumber={v.registration_number}
                        disabled
                      />

                      {v.qr?.status !== "inactive" && (
                        <button
                          type="button"
                          onClick={() => setTab("orders")}
                          className="mt-3 w-full rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-700 sm:w-auto"
                        >
                          Scan UPI QR &amp; Submit UTR
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* VEHICLES & CONTACTS TAB */}
        {tab === "vehicles" && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-[#0B1F3A]">
                  Vehicles &amp; Emergency Contacts
                </h2>
                <p className="text-xs text-slate-600">
                  Using {data.vehicles.length} of {maxVehicles} vehicle slots • Up to {maxContacts}{" "}
                  contacts per vehicle
                </p>
              </div>
              {data.vehicles.length < maxVehicles ? (
                <button
                  type="button"
                  onClick={() => setShowAddVehicle((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  <Plus className="h-4 w-4" /> Add Vehicle
                </button>
              ) : (
                data.availablePlans.some((p) => p.max_vehicles > maxVehicles) && (
                  <button
                    type="button"
                    onClick={() => {
                      const nextPlan = data.availablePlans.find((p) => p.max_vehicles > maxVehicles);
                      if (nextPlan) handleUpgradePlan(nextPlan.slug);
                    }}
                    className="rounded-xl bg-[#0B1F3A] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#132d52]"
                  >
                    Upgrade Vehicle Plan
                  </button>
                )
              )}
            </div>

            {showAddVehicle && (
              <form
                onSubmit={handleAddVehicle}
                className="rounded-3xl border border-emerald-200 bg-white p-6 shadow-sm"
              >
                <h3 className="text-base font-bold text-[#0B1F3A]">Add New Vehicle</h3>
                <div className="mt-4 grid gap-4 sm:grid-cols-3">
                  <input
                    required
                    placeholder="Owner Name"
                    value={newVehicle.owner_name}
                    onChange={(e) => setNewVehicle({ ...newVehicle, owner_name: e.target.value })}
                    className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                  <input
                    required
                    placeholder="Registration No (e.g. KA02CD9999)"
                    value={newVehicle.registration_number}
                    onChange={(e) =>
                      setNewVehicle({
                        ...newVehicle,
                        registration_number: e.target.value.toUpperCase(),
                      })
                    }
                    className="rounded-xl border border-slate-300 px-3 py-2 text-sm uppercase"
                  />
                  <input
                    required
                    placeholder="Vehicle Model"
                    value={newVehicle.model}
                    onChange={(e) => setNewVehicle({ ...newVehicle, model: e.target.value })}
                    className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                  <select
                    value={newVehicle.vehicle_type}
                    onChange={(e) => setNewVehicle({ ...newVehicle, vehicle_type: e.target.value })}
                    className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    {VEHICLE_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                  <select
                    value={newVehicle.blood_group}
                    onChange={(e) => setNewVehicle({ ...newVehicle, blood_group: e.target.value })}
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
                    value={newVehicle.emergency_instructions}
                    onChange={(e) =>
                      setNewVehicle({ ...newVehicle, emergency_instructions: e.target.value })
                    }
                    className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div className="mt-4 flex gap-2">
                  <button
                    type="submit"
                    className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white"
                  >
                    Save Vehicle
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAddVehicle(false)}
                    className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            {data.vehicles.map((v) => (
              <div
                key={v.id}
                className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h3 className="text-lg font-bold text-[#0B1F3A]">
                      {v.model} ({v.registration_number})
                    </h3>
                    <p className="text-xs text-slate-600">
                      Owner: {v.owner_name} • {v.vehicle_type}
                      {v.blood_group ? ` • Blood Group: ${v.blood_group}` : ""}
                    </p>
                    {v.emergency_instructions && (
                      <p className="mt-1 text-xs text-slate-500">
                        Instructions: {v.emergency_instructions}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingVehicleId(v.id);
                        setEditVehicleForm({
                          owner_name: v.owner_name,
                          registration_number: v.registration_number,
                          model: v.model,
                          vehicle_type: v.vehicle_type,
                          blood_group: v.blood_group || "",
                          emergency_instructions: v.emergency_instructions || "",
                        });
                      }}
                      className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50"
                    >
                      Edit Vehicle
                    </button>
                    <button
                      type="button"
                      onClick={() => startEditContacts(v)}
                      className="rounded-xl bg-[#0B1F3A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#132d52]"
                    >
                      Manage Contacts
                    </button>
                    {data.vehicles.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleDeleteVehicle(v.id)}
                        className="rounded-xl border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>

                {editingVehicleId === v.id && (
                  <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <div className="grid gap-3 sm:grid-cols-3">
                      <input
                        value={editVehicleForm.owner_name}
                        onChange={(e) =>
                          setEditVehicleForm({ ...editVehicleForm, owner_name: e.target.value })
                        }
                        placeholder="Owner Name"
                        className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                      />
                      <input
                        value={editVehicleForm.registration_number}
                        onChange={(e) =>
                          setEditVehicleForm({
                            ...editVehicleForm,
                            registration_number: e.target.value.toUpperCase(),
                          })
                        }
                        placeholder="Reg Number"
                        className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm uppercase"
                      />
                      <input
                        value={editVehicleForm.model}
                        onChange={(e) =>
                          setEditVehicleForm({ ...editVehicleForm, model: e.target.value })
                        }
                        placeholder="Model"
                        className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                      />
                      <select
                        value={editVehicleForm.vehicle_type}
                        onChange={(e) =>
                          setEditVehicleForm({ ...editVehicleForm, vehicle_type: e.target.value })
                        }
                        className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                      >
                        {VEHICLE_TYPES.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                      <select
                        value={editVehicleForm.blood_group}
                        onChange={(e) =>
                          setEditVehicleForm({ ...editVehicleForm, blood_group: e.target.value })
                        }
                        className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                      >
                        <option value="">Blood Group</option>
                        {BLOOD_GROUPS.filter(Boolean).map((bg) => (
                          <option key={bg} value={bg}>
                            {bg}
                          </option>
                        ))}
                      </select>
                      <input
                        value={editVehicleForm.emergency_instructions}
                        onChange={(e) =>
                          setEditVehicleForm({
                            ...editVehicleForm,
                            emergency_instructions: e.target.value,
                          })
                        }
                        placeholder="Emergency Instructions"
                        className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                      />
                    </div>
                    <div className="mt-3 flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleSaveVehicle(v.id)}
                        className="rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700"
                      >
                        Save Changes
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingVehicleId(null)}
                        className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}

                {/* Contacts List */}
                {v.contacts.length === 0 ? (
                  <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
                    No emergency contacts added yet. Click{" "}
                    <span className="font-bold">Manage Contacts</span> above to add up to{" "}
                    {maxContacts} priority contacts.
                  </div>
                ) : (
                  <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {v.contacts.map((c, idx) => (
                      <div
                        key={c.id || idx}
                        className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5"
                      >
                        <div>
                          <p className="text-xs font-bold text-[#0B1F3A]">
                            #{c.priority} {c.name} ({c.relationship})
                          </p>
                          <p className="text-xs text-slate-600">{c.mobile}</p>
                        </div>
                        <PhoneCall className="h-4 w-4 text-red-600" />
                      </div>
                    ))}
                  </div>
                )}

                {editingContactsVehicleId === v.id && (
                  <div className="mt-4 rounded-2xl border border-red-200 bg-red-50/40 p-4">
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-bold text-[#0B1F3A]">
                        Edit Emergency Contacts (Max {maxContacts})
                      </h4>
                      {contactDrafts.length < maxContacts && (
                        <button
                          type="button"
                          onClick={() =>
                            setContactDrafts((prev) => [
                              ...prev,
                              {
                                name: "",
                                relationship: "Spouse",
                                mobile: "",
                                priority: prev.length + 1,
                                whatsapp_enabled: true,
                              },
                            ])
                          }
                          className="inline-flex items-center gap-1 rounded-lg bg-[#0B1F3A] px-3 py-1.5 text-xs font-semibold text-white"
                        >
                          <Plus className="h-3.5 w-3.5" /> Add
                        </button>
                      )}
                    </div>
                    <div className="mt-3 space-y-2.5">
                      {contactDrafts.map((c, idx) => (
                        <div key={idx} className="grid gap-2 sm:grid-cols-12 sm:items-center">
                          <input
                            placeholder="Name"
                            value={c.name}
                            onChange={(e) =>
                              setContactDrafts((prev) =>
                                prev.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x))
                              )
                            }
                            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs sm:col-span-3"
                          />
                          <select
                            value={c.relationship}
                            onChange={(e) =>
                              setContactDrafts((prev) =>
                                prev.map((x, i) =>
                                  i === idx ? { ...x, relationship: e.target.value } : x
                                )
                              )
                            }
                            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs sm:col-span-2"
                          >
                            {RELATIONSHIPS.map((r) => (
                              <option key={r} value={r}>
                                {r}
                              </option>
                            ))}
                          </select>
                          <input
                            placeholder="Mobile"
                            value={c.mobile}
                            onChange={(e) =>
                              setContactDrafts((prev) =>
                                prev.map((x, i) => (i === idx ? { ...x, mobile: e.target.value } : x))
                              )
                            }
                            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs sm:col-span-3"
                          />
                          <select
                            value={c.priority}
                            onChange={(e) =>
                              setContactDrafts((prev) =>
                                prev.map((x, i) =>
                                  i === idx ? { ...x, priority: Number(e.target.value) } : x
                                )
                              )
                            }
                            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs sm:col-span-2"
                          >
                            {Array.from({ length: maxContacts }, (_, i) => i + 1).map((p) => (
                              <option key={p} value={p}>
                                {p === 1
                                  ? "Priority 1 (Primary)"
                                  : p === 2
                                  ? "Priority 2 (Secondary)"
                                  : `Priority ${p}`}
                              </option>
                            ))}
                          </select>
                          <div className="flex items-center justify-between sm:col-span-2">
                            <label className="flex items-center gap-1 text-xs">
                              <input
                                type="checkbox"
                                checked={Boolean(c.whatsapp_enabled)}
                                onChange={(e) =>
                                  setContactDrafts((prev) =>
                                    prev.map((x, i) =>
                                      i === idx ? { ...x, whatsapp_enabled: e.target.checked } : x
                                    )
                                  )
                                }
                              />
                              WA
                            </label>
                            {contactDrafts.length > 1 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setContactDrafts((prev) => prev.filter((_, i) => i !== idx))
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
                    <div className="mt-4 flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleSaveContacts(v.id)}
                        className="rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700"
                      >
                        Save Contacts
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingContactsVehicleId(null)}
                        className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* ORDERS TAB */}
        {tab === "orders" && (
          <div className="space-y-6">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex flex-col gap-5 border-b border-slate-100 pb-5 sm:flex-row sm:items-center">
                <div className="shrink-0 overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 p-2">
                  <img
                    src="/images/payment-upi-qr.jpg"
                    alt="Scan UPI QR to pay"
                    className="h-44 w-36 object-contain"
                  />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-[#0B1F3A]">
                    Scan UPI QR &amp; Order History
                  </h2>
                  <p className="mt-1 text-xs text-slate-600">
                    Scan this QR to pay via any UPI app, then submit your 12-digit UTR below.
                  </p>
                  <p className="mt-2 text-xs text-slate-700">
                    Payee: <span className="font-bold">{data.paymentConfig.upi_payee_name}</span>{" "}
                    • UPI ID:{" "}
                    <span className="font-mono font-bold text-red-600">
                      {data.paymentConfig.upi_id}
                    </span>
                  </p>
                </div>
              </div>

              <div className="mt-5 space-y-4">
                {data.orders.map((ord) => (
                  <div
                    key={ord.id}
                    className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="font-mono text-sm font-bold text-[#0B1F3A]">
                          {ord.order_number} • {ord.plan_name} Plan
                        </p>
                        <p className="text-xs text-slate-500">
                          Amount: {formatCurrencyINR(ord.total_amount)} • Method:{" "}
                          {ord.payment_method.toUpperCase()} • Placed: {ord.created_at}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#0B1F3A] ring-1 ring-slate-200">
                          {ORDER_STATUS_LABELS[ord.order_status] || ord.order_status}
                        </span>
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-bold uppercase ${
                            ord.payment_status === "paid"
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {ord.payment_status.replace("_", " ")}
                        </span>
                      </div>
                    </div>

                    {ord.transaction_ref && (
                      <p className="mt-2 text-xs text-slate-600">
                        Transaction Ref: <span className="font-mono font-semibold">{ord.transaction_ref}</span>
                      </p>
                    )}

                    {ord.payment_status !== "paid" && ord.payment_method === "upi" && (
                      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                        <input
                          type="text"
                          value={txRefs[ord.id] ?? ord.transaction_ref ?? ""}
                          onChange={(e) =>
                            setTxRefs((prev) => ({ ...prev, [ord.id]: e.target.value }))
                          }
                          placeholder="Enter UPI UTR / Transaction Reference"
                          className="w-full flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => handleSubmitTxRef(ord.id)}
                          className="w-full rounded-xl bg-[#0B1F3A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#132d52] sm:w-auto"
                        >
                          Submit Payment Ref
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Upgrade Plan Options (shown only when multiple plans are active) */}
            {data.availablePlans.length > 1 && (
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <h3 className="text-base font-bold text-[#0B1F3A]">Upgrade or Add Plan</h3>
                <div className="mt-4 grid gap-4 md:grid-cols-3">
                  {data.availablePlans.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between rounded-2xl border border-slate-200 p-4"
                    >
                      <div>
                        <p className="font-bold text-[#0B1F3A]">{p.name}</p>
                        <p className="text-xs text-slate-500">
                          {p.max_vehicles} vehicles • {p.max_contacts_per_vehicle} contacts
                        </p>
                        <p className="mt-1 text-sm font-extrabold text-red-600">
                          {formatCurrencyINR(p.price_inr)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleUpgradePlan(p.slug)}
                        className="rounded-xl bg-red-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-700"
                      >
                        Order
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* SCAN HISTORY TAB */}
        {tab === "scans" && (
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold text-[#0B1F3A]">Internal QR Scan Notifications</h2>
            <p className="mt-1 text-xs text-slate-500">
              Every time your sticker is scanned, date/time and coarse device type are recorded here.
            </p>

            {data.scanLogs.length === 0 ? (
              <p className="mt-6 text-sm text-slate-500">No scans recorded yet.</p>
            ) : (
              <div className="mt-5 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="py-3 pr-4">QR ID</th>
                      <th className="py-3 pr-4">Vehicle</th>
                      <th className="py-3 pr-4">Device</th>
                      <th className="py-3">Scanned At (UTC)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {data.scanLogs.map((s) => (
                      <tr key={s.id}>
                        <td className="py-3 pr-4 font-mono font-bold text-[#0B1F3A]">{s.qr_uid}</td>
                        <td className="py-3 pr-4">
                          {s.model} ({s.registration_number})
                        </td>
                        <td className="py-3 pr-4">{s.user_agent_summary}</td>
                        <td className="py-3 text-slate-500">{s.scanned_at}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* PROFILE & PRIVACY TAB */}
        {tab === "profile" && (
          <div className="grid gap-6 lg:grid-cols-12">
            <form
              onSubmit={handleSaveProfile}
              className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7"
            >
              <h2 className="text-lg font-bold text-[#0B1F3A]">
                Edit Profile &amp; Public Visibility Settings
              </h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Full Name</label>
                  <input
                    required
                    value={profileForm.full_name}
                    onChange={(e) => setProfileForm({ ...profileForm, full_name: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Email (Private)
                  </label>
                  <input
                    type="email"
                    value={profileForm.email}
                    onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">City</label>
                  <input
                    required
                    value={profileForm.city}
                    onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">State</label>
                  <input
                    required
                    value={profileForm.state}
                    onChange={(e) => setProfileForm({ ...profileForm, state: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <h3 className="mt-6 text-sm font-bold text-[#0B1F3A]">
                Public Emergency Profile Visibility
              </h3>
              <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                {(
                  [
                    ["show_owner_name", "Show Owner Name"],
                    ["show_vehicle_number", "Show Registration Number"],
                    ["show_city_state", "Show City & State"],
                    ["show_blood_group", "Show Blood Group"],
                    ["show_phone_numbers", "Enable Call Buttons"],
                    ["mask_phone_digits", "Mask Displayed Digits"],
                    ["show_whatsapp_buttons", "Enable WhatsApp Buttons"],
                  ] as const
                ).map(([key, label]) => (
                  <label
                    key={key}
                    className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700"
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(profileForm[key])}
                      onChange={(e) =>
                        setProfileForm((prev) => ({ ...prev, [key]: e.target.checked }))
                      }
                    />
                    {label}
                  </label>
                ))}
              </div>

              <button
                type="submit"
                className="mt-6 inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-red-700"
              >
                <CheckCircle2 className="h-4 w-4" /> Save Profile &amp; Privacy
              </button>
            </form>

            <div className="space-y-6 lg:col-span-5">
              <form
                onSubmit={handleChangePassword}
                className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <h2 className="text-base font-bold text-[#0B1F3A]">Change Password</h2>
                <div className="mt-4 space-y-3">
                  <input
                    type="password"
                    required
                    placeholder="Current Password"
                    value={passwordForm.current_password}
                    onChange={(e) =>
                      setPasswordForm({ ...passwordForm, current_password: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                  <input
                    type="password"
                    required
                    minLength={8}
                    placeholder="New Password (min 8 chars)"
                    value={passwordForm.new_password}
                    onChange={(e) =>
                      setPasswordForm({ ...passwordForm, new_password: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="mt-4 rounded-xl bg-[#0B1F3A] px-4 py-2 text-xs font-semibold text-white"
                >
                  Update Password
                </button>
              </form>

              <div className="rounded-3xl border border-red-200 bg-red-50/60 p-6">
                <h2 className="text-base font-bold text-red-900">Danger Zone • Delete Account</h2>
                <p className="mt-1 text-xs text-red-700">
                  Permanently remove your profile, vehicles, emergency contacts, and deactivate your
                  QR codes.
                </p>
                <button
                  type="button"
                  onClick={handleDeleteAccount}
                  className="mt-4 rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700"
                >
                  Delete My Account
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
      <footer className="mt-8 border-t border-slate-200 bg-white py-5 text-center text-xs text-slate-600">
        <span className="font-semibold text-[#0B1F3A]">Powered by AlertRide - 9408924916</span> •
        Scan • Connect • Get Help
      </footer>
    </div>
  );
}
