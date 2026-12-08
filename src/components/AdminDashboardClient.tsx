"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  BarChart3,
  CheckCircle2,
  Download,
  LogOut,
  PackageCheck,
  Printer,
  QrCode,
  RefreshCw,
  Search,
  Settings,
  ShoppingBag,
  Users,
} from "lucide-react";
import AdminInventoryTab from "@/components/AdminInventoryTab";
import QrDownloadButtons from "@/components/QrDownloadButtons";
import { formatCurrencyINR, ORDER_STATUSES, ORDER_STATUS_LABELS } from "@/lib/constants";

type AdminTab = "overview" | "inventory" | "customers" | "orders" | "qrs" | "cms";

interface AdminOverview {
  admin: { id: number; username: string; full_name: string; role: string };
  csrf_token: string;
  analytics: {
    total_customers: number;
    total_vehicles: number;
    total_qr_codes: number;
    active_qr_codes: number;
    inactive_qr_codes: number;
    total_orders: number;
    pending_orders: number;
    confirmed_orders: number;
    total_revenue: number;
  };
  scanLogs: Array<{
    id: number;
    qr_uid: string;
    scanned_at: string;
    device_type: string;
    user_agent_summary: string;
    registration_number: string;
    model: string;
    customer_name: string;
    city: string;
  }>;
  qrReports: Array<{
    id: number;
    qr_uid: string;
    report_type: string;
    notes: string;
    reporter_contact: string | null;
    status: string;
    created_at: string;
  }>;
  contactMessages: Array<{
    id: number;
    name: string;
    email: string;
    mobile: string | null;
    subject: string;
    message: string;
    created_at: string;
  }>;
}

interface AdminCustomer {
  id: number;
  full_name: string;
  mobile: string;
  email: string | null;
  city: string;
  state: string;
  is_blocked: number;
  created_at: string;
  vehicle_count: number;
  contact_count: number;
  active_qr_count: number;
}

interface AdminOrder {
  id: number;
  order_number: string;
  customer_name: string;
  customer_mobile: string;
  customer_city: string;
  plan_name: string;
  total_amount: number;
  payment_method: string;
  order_status: string;
  payment_status: string;
  transaction_ref: string | null;
  admin_notes: string | null;
  created_at: string;
}

interface AdminQr {
  id: number;
  qr_uid: string;
  status: string;
  qr_url: string;
  qr_data_url: string;
  regenerated_count: number;
  owner_name: string;
  registration_number: string;
  model: string;
  customer_name: string;
  customer_mobile: string;
  city: string;
  scan_count: number;
}

interface AdminCmsData {
  plans: Array<{
    id: number;
    slug: string;
    name: string;
    description: string;
    price_inr: number;
    max_vehicles: number;
    max_contacts_per_vehicle: number;
    sticker_count: number;
    features_json: string;
    is_active: number;
  }>;
  faqs: Array<{
    id: number;
    question: string;
    answer: string;
    sort_order: number;
    is_published: number;
  }>;
  coupons: Array<{
    id: number;
    code: string;
    discount_type: "percent" | "flat";
    discount_value: number;
    min_order_amount: number;
    max_uses: number;
    used_count: number;
    is_active: number;
  }>;
  settings: Record<string, string>;
}

export default function AdminDashboardClient() {
  const router = useRouter();
  const [tab, setTab] = useState<AdminTab>("overview");
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [customers, setCustomers] = useState<AdminCustomer[]>([]);
  const [customerSearch, setCustomerSearch] = useState("");
  const [inspectedCustomer, setInspectedCustomer] = useState<{
    customer: AdminCustomer;
    vehicles: Array<{
      id: number;
      model: string;
      registration_number: string;
      vehicle_type: string;
      qr_uid: string | null;
      qr_status: string | null;
    }>;
    contacts: Array<{
      id: number;
      vehicle_id: number;
      name: string;
      relationship: string;
      mobile: string;
      priority: number;
    }>;
  } | null>(null);
  const [editingCustomer, setEditingCustomer] = useState<AdminCustomer | null>(null);
  const [newCustomerPassword, setNewCustomerPassword] = useState("");

  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [orderEdits, setOrderEdits] = useState<
    Record<number, { order_status: string; payment_status: string; transaction_ref: string }>
  >({});

  const [qrs, setQrs] = useState<AdminQr[]>([]);
  const [cms, setCms] = useState<AdminCmsData | null>(null);
  const [settingsDraft, setSettingsDraft] = useState<Record<string, string>>({});
  const [newFaq, setNewFaq] = useState({ question: "", answer: "", sort_order: 10 });
  const [newCoupon, setNewCoupon] = useState({
    code: "",
    discount_type: "flat" as "flat" | "percent",
    discount_value: 50,
    min_order_amount: 299,
    max_uses: 100,
  });

  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  function notify(type: "ok" | "err", text: string) {
    setToast({ type, text });
    setTimeout(() => setToast(null), 5000);
  }

  const loadAll = useCallback(
    async (searchQuery = "") => {
      try {
        const ovRes = await fetch("/api/admin/overview", { cache: "no-store" });
        if (ovRes.status === 401) {
          router.replace("/admin/login");
          return;
        }
        const ovJson: AdminOverview = await ovRes.json();
        setOverview(ovJson);

        const [custRes, ordRes, qrRes, cmsRes] = await Promise.all([
          fetch(`/api/admin/customers?q=${encodeURIComponent(searchQuery)}`, { cache: "no-store" }),
          fetch("/api/admin/orders", { cache: "no-store" }),
          fetch("/api/admin/qrs", { cache: "no-store" }),
          fetch("/api/admin/cms", { cache: "no-store" }),
        ]);

        const [custJson, ordJson, qrJson, cmsJson] = await Promise.all([
          custRes.json(),
          ordRes.json(),
          qrRes.json(),
          cmsRes.json(),
        ]);

        setCustomers(custJson.customers || []);
        const loadedOrders: AdminOrder[] = ordJson.orders || [];
        setOrders(loadedOrders);
        const initialEdits: Record<
          number,
          { order_status: string; payment_status: string; transaction_ref: string }
        > = {};
        for (const o of loadedOrders) {
          initialEdits[o.id] = {
            order_status: o.order_status,
            payment_status: o.payment_status || "unpaid",
            transaction_ref: o.transaction_ref || "",
          };
        }
        setOrderEdits(initialEdits);
        setQrs(qrJson.qrs || []);
        setCms(cmsJson);
        setSettingsDraft(cmsJson.settings || {});
      } catch {
        notify("err", "Failed to load admin console");
      } finally {
        setLoading(false);
      }
    },
    [router]
  );

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function adminMutate(url: string, method: string, body?: unknown) {
    if (!overview) return null;
    const res = await fetch(url, {
      method,
      headers: {
        "Content-Type": "application/json",
        "x-csrf-token": overview.csrf_token,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.error || "Admin request failed");
    return json;
  }

  async function handleLogout() {
    try {
      await adminMutate("/api/admin/logout", "POST");
    } finally {
      router.push("/admin/login");
      router.refresh();
    }
  }

  async function handleSearchCustomers(e: React.FormEvent) {
    e.preventDefault();
    await loadAll(customerSearch);
  }

  async function handleInspectCustomer(id: number) {
    try {
      const res = await fetch(`/api/admin/customers/${id}`, { cache: "no-store" });
      const json = await res.json();
      setInspectedCustomer(json);
    } catch {
      notify("err", "Failed to load customer details");
    }
  }

  async function handleToggleBlockCustomer(c: AdminCustomer) {
    try {
      await adminMutate(`/api/admin/customers/${c.id}`, "PATCH", {
        is_blocked: c.is_blocked !== 1,
      });
      notify("ok", c.is_blocked ? "Customer unblocked." : "Customer blocked.");
      await loadAll(customerSearch);
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Failed to update customer");
    }
  }

  async function handleSaveCustomerEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingCustomer) return;
    try {
      await adminMutate(`/api/admin/customers/${editingCustomer.id}`, "PATCH", {
        full_name: editingCustomer.full_name,
        city: editingCustomer.city,
        state: editingCustomer.state,
        email: editingCustomer.email || "",
        new_password: newCustomerPassword || "",
      });
      setEditingCustomer(null);
      setNewCustomerPassword("");
      notify("ok", "Customer updated.");
      await loadAll(customerSearch);
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Failed to update customer");
    }
  }

  async function handleUpdateOrder(orderId: number, approveAndActivate = false) {
    try {
      const edit = orderEdits[orderId];
      await adminMutate(`/api/admin/orders/${orderId}`, "PATCH", {
        order_status: edit?.order_status,
        payment_status: edit?.payment_status,
        transaction_ref: edit?.transaction_ref,
        approve_and_activate_qr: approveAndActivate,
      });
      notify(
        "ok",
        approveAndActivate
          ? "Order approved, payment marked paid, and customer QR activated!"
          : "Order & payment updated."
      );
      await loadAll(customerSearch);
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Failed to update order");
    }
  }

  async function handleQrAction(qrId: number, action: "activate" | "deactivate" | "regenerate") {
    if (
      action === "regenerate" &&
      !confirm("Regenerating will invalidate the old QR code URL. Continue?")
    ) {
      return;
    }
    try {
      await adminMutate(`/api/admin/qrs/${qrId}/action`, "POST", { action });
      notify("ok", `QR ${action} completed.`);
      await loadAll(customerSearch);
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "QR action failed");
    }
  }

  async function handleResolveReport(reportId: number) {
    try {
      await adminMutate(`/api/admin/reports/${reportId}`, "PATCH", { status: "resolved" });
      notify("ok", "QR report marked resolved.");
      await loadAll(customerSearch);
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Failed to resolve report");
    }
  }

  async function handleSavePlan(plan: AdminCmsData["plans"][number], price: number, desc: string) {
    try {
      const features = JSON.parse(plan.features_json || "[]");
      await adminMutate(`/api/admin/plans/${plan.id}`, "PATCH", {
        price_inr: price,
        description: desc,
        max_vehicles: plan.max_vehicles,
        max_contacts_per_vehicle: plan.max_contacts_per_vehicle,
        sticker_count: plan.sticker_count,
        features,
        is_active: plan.is_active === 1,
      });
      notify("ok", `${plan.name} plan pricing updated!`);
      await loadAll(customerSearch);
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Failed to update plan");
    }
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    try {
      await adminMutate("/api/admin/settings", "PUT", { settings: settingsDraft });
      notify("ok", "Website settings saved.");
      await loadAll(customerSearch);
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Failed to save settings");
    }
  }

  async function handleCreateFaq(e: React.FormEvent) {
    e.preventDefault();
    try {
      await adminMutate("/api/admin/faqs", "POST", { ...newFaq, is_published: true });
      setNewFaq({ question: "", answer: "", sort_order: 10 });
      notify("ok", "FAQ added.");
      await loadAll(customerSearch);
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Failed to add FAQ");
    }
  }

  async function handleDeleteFaq(id: number) {
    try {
      await adminMutate(`/api/admin/faqs/${id}`, "DELETE");
      notify("ok", "FAQ removed.");
      await loadAll(customerSearch);
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Failed to delete FAQ");
    }
  }

  async function handleCreateCoupon(e: React.FormEvent) {
    e.preventDefault();
    try {
      await adminMutate("/api/admin/coupons", "POST", newCoupon);
      setNewCoupon({
        code: "",
        discount_type: "flat",
        discount_value: 50,
        min_order_amount: 299,
        max_uses: 100,
      });
      notify("ok", "Coupon created.");
      await loadAll(customerSearch);
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Failed to create coupon");
    }
  }

  async function handleToggleCoupon(id: number, currentActive: number) {
    try {
      await adminMutate(`/api/admin/coupons/${id}`, "PATCH", { is_active: currentActive !== 1 });
      await loadAll(customerSearch);
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Failed to toggle coupon");
    }
  }

  if (loading || !overview) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-600">
        Loading Admin Console...
      </div>
    );
  }

  const a = overview.analytics;

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-[#0B1F3A] text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500 text-white">
              <QrCode className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-bold">Smart Emergency QR • Admin Console</h1>
              <p className="text-xs text-slate-300">
                Signed in as {overview.admin.full_name} ({overview.admin.username})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="rounded-xl border border-white/20 px-3.5 py-2 text-xs font-semibold hover:bg-white/10"
            >
              View Public Site
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3.5 py-2 text-xs font-semibold hover:bg-white/20"
            >
              <LogOut className="h-3.5 w-3.5" /> Logout
            </button>
          </div>
        </div>

        <div className="mx-auto flex max-w-7xl gap-2 overflow-x-auto px-4 pb-3 sm:px-6 lg:px-8">
          {(
            [
              { id: "overview", label: "Analytics & Logs", icon: BarChart3 },
              { id: "inventory", label: "Sticker Inventory", icon: PackageCheck },
              { id: "orders", label: "Orders & Manual Payments", icon: ShoppingBag },
              { id: "qrs", label: "QR Management", icon: QrCode },
              { id: "customers", label: "Customers", icon: Users },
              { id: "cms", label: "Pricing, Content, FAQs & Coupons", icon: Settings },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                tab === t.id
                  ? "bg-emerald-500 text-white"
                  : "bg-white/10 text-slate-200 hover:bg-white/20"
              }`}
            >
              <t.icon className="h-3.5 w-3.5" />
              {t.label}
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

        {/* OVERVIEW & ANALYTICS */}
        {tab === "overview" && (
          <div className="space-y-8">
            <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-5">
              {[
                { label: "Total Customers", val: a.total_customers },
                { label: "Total Vehicles", val: a.total_vehicles },
                { label: "Total QR Codes", val: a.total_qr_codes },
                { label: "Active QRs", val: a.active_qr_codes, accent: "text-emerald-600" },
                { label: "Inactive / Pending QRs", val: a.inactive_qr_codes, accent: "text-amber-600" },
                { label: "Total Orders", val: a.total_orders },
                { label: "Pending Orders", val: a.pending_orders, accent: "text-amber-600" },
                { label: "Confirmed Orders", val: a.confirmed_orders, accent: "text-emerald-600" },
                {
                  label: "Total Verified Revenue",
                  val: formatCurrencyINR(a.total_revenue),
                  accent: "text-[#0B1F3A]",
                },
              ].map((card) => (
                <div
                  key={card.label}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    {card.label}
                  </p>
                  <p className={`mt-1.5 text-2xl font-extrabold ${card.accent || "text-[#0B1F3A]"}`}>
                    {card.val}
                  </p>
                </div>
              ))}
            </div>

            {/* QR Damage Reports */}
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-base font-bold text-[#0B1F3A]">
                Damaged / Incorrect QR Reports ({overview.qrReports.length})
              </h2>
              {overview.qrReports.length === 0 ? (
                <p className="mt-3 text-xs text-slate-500">No QR reports submitted yet.</p>
              ) : (
                <div className="mt-4 space-y-2.5">
                  {overview.qrReports.map((rep) => (
                    <div
                      key={rep.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs"
                    >
                      <div>
                        <span className="font-mono font-bold text-[#0B1F3A]">{rep.qr_uid}</span> •{" "}
                        <span className="font-semibold uppercase text-amber-700">
                          {rep.report_type}
                        </span>
                        <p className="mt-1 text-slate-700">{rep.notes}</p>
                        {rep.reporter_contact && (
                          <p className="text-slate-500">Reporter: {rep.reporter_contact}</p>
                        )}
                      </div>
                      {rep.status === "open" ? (
                        <button
                          type="button"
                          onClick={() => handleResolveReport(rep.id)}
                          className="rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white"
                        >
                          Mark Resolved
                        </button>
                      ) : (
                        <span className="rounded-full bg-emerald-100 px-2.5 py-1 font-semibold text-emerald-800">
                          Resolved
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Recent Scan Logs */}
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-emerald-600" />
                <h2 className="text-base font-bold text-[#0B1F3A]">Recent Global Scan History</h2>
              </div>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 uppercase text-slate-500">
                    <tr>
                      <th className="py-2.5 pr-4">QR ID</th>
                      <th className="py-2.5 pr-4">Vehicle</th>
                      <th className="py-2.5 pr-4">Customer</th>
                      <th className="py-2.5 pr-4">Device</th>
                      <th className="py-2.5">Scanned At</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {overview.scanLogs.map((s) => (
                      <tr key={s.id}>
                        <td className="py-2.5 pr-4 font-mono font-bold text-[#0B1F3A]">
                          {s.qr_uid}
                        </td>
                        <td className="py-2.5 pr-4">
                          {s.model} ({s.registration_number})
                        </td>
                        <td className="py-2.5 pr-4">
                          {s.customer_name} ({s.city})
                        </td>
                        <td className="py-2.5 pr-4">{s.user_agent_summary}</td>
                        <td className="py-2.5 text-slate-500">{s.scanned_at}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* STICKER INVENTORY */}
        {tab === "inventory" && (
          <AdminInventoryTab
            csrfToken={overview.csrf_token}
            orders={orders.map((o) => ({
              id: o.id,
              order_number: o.order_number,
              customer_name: o.customer_name,
              plan_name: o.plan_name,
            }))}
            onNotify={notify}
          />
        )}

        {/* ORDERS & MANUAL PAYMENTS */}
        {tab === "orders" && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-[#0B1F3A]">
              Order &amp; Manual Payment Verification
            </h2>
            {orders.map((ord) => {
              const edit = orderEdits[ord.id] || {
                order_status: ord.order_status,
                payment_status: ord.payment_status,
                transaction_ref: ord.transaction_ref || "",
              };
              return (
                <div
                  key={ord.id}
                  className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <p className="font-mono text-sm font-extrabold text-[#0B1F3A]">
                        {ord.order_number} • {ord.plan_name} ({formatCurrencyINR(ord.total_amount)})
                      </p>
                      <p className="mt-0.5 text-xs text-slate-600">
                        {ord.customer_name} • {ord.customer_mobile} • {ord.customer_city} • Method:{" "}
                        <span className="font-bold uppercase">{ord.payment_method}</span>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleUpdateOrder(ord.id, true)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="h-4 w-4" /> Approve Order &amp; Activate QR
                    </button>
                  </div>

                  <div className="mt-4 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-4 sm:items-end">
                    <div>
                      <label className="block text-[11px] font-semibold uppercase text-slate-500">
                        Order Status
                      </label>
                      <select
                        value={edit.order_status}
                        onChange={(e) =>
                          setOrderEdits((prev) => ({
                            ...prev,
                            [ord.id]: { ...edit, order_status: e.target.value },
                          }))
                        }
                        className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                      >
                        {ORDER_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {ORDER_STATUS_LABELS[st]}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold uppercase text-slate-500">
                        Payment Status
                      </label>
                      <select
                        value={edit.payment_status}
                        onChange={(e) =>
                          setOrderEdits((prev) => ({
                            ...prev,
                            [ord.id]: { ...edit, payment_status: e.target.value },
                          }))
                        }
                        className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                      >
                        <option value="unpaid">Unpaid</option>
                        <option value="pending_verification">Pending Verification</option>
                        <option value="paid">Paid (Verified)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold uppercase text-slate-500">
                        Transaction Ref / UTR
                      </label>
                      <input
                        type="text"
                        value={edit.transaction_ref}
                        onChange={(e) =>
                          setOrderEdits((prev) => ({
                            ...prev,
                            [ord.id]: { ...edit, transaction_ref: e.target.value },
                          }))
                        }
                        placeholder="UPI Ref / Receipt #"
                        className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => handleUpdateOrder(ord.id, false)}
                      className="rounded-xl bg-[#0B1F3A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#132d52]"
                    >
                      Save Status
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* QR MANAGEMENT */}
        {tab === "qrs" && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-[#0B1F3A]">Dynamic QR Code Management</h2>
            <div className="grid gap-5 lg:grid-cols-2">
              {qrs.map((qr) => (
                <div
                  key={qr.id}
                  className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-mono text-base font-extrabold text-[#0B1F3A]">
                        {qr.qr_uid}
                      </p>
                      <p className="text-xs font-semibold text-slate-700">
                        {qr.model} • {qr.registration_number}
                      </p>
                      <p className="text-xs text-slate-500">
                        {qr.customer_name} ({qr.customer_mobile}) • {qr.city} • Scans:{" "}
                        {qr.scan_count}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-bold uppercase ${
                        qr.status === "active"
                          ? "bg-emerald-100 text-emerald-800"
                          : qr.status === "pending"
                          ? "bg-amber-100 text-amber-800"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {qr.status}
                    </span>
                  </div>

                  <div className="mt-4 flex flex-col gap-4 border-t border-slate-100 pt-4 sm:flex-row sm:items-center">
                    <img
                      src={qr.qr_data_url}
                      alt={qr.qr_uid}
                      className="h-28 w-28 rounded-xl border border-slate-200 p-1"
                    />
                    <div className="flex-1 space-y-2.5">
                      <QrDownloadButtons
                        qrUid={qr.qr_uid}
                        qrUrl={qr.qr_url}
                        vehicleModel={qr.model}
                        registrationNumber={qr.registration_number}
                        compact
                      />
                      <div className="flex flex-wrap gap-2">
                        {qr.status !== "active" ? (
                          <button
                            type="button"
                            onClick={() => handleQrAction(qr.id, "activate")}
                            className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white"
                          >
                            Activate
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleQrAction(qr.id, "deactivate")}
                            className="rounded-xl bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white"
                          >
                            Deactivate
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleQrAction(qr.id, "regenerate")}
                          className="inline-flex items-center gap-1 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700"
                        >
                          <RefreshCw className="h-3 w-3" /> Regenerate
                        </button>
                        <Link
                          href={`/admin/print/${qr.qr_uid}`}
                          className="inline-flex items-center gap-1 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-[#0B1F3A]"
                        >
                          <Printer className="h-3 w-3" /> Print Sticker
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* CUSTOMERS */}
        {tab === "customers" && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <form onSubmit={handleSearchCustomers} className="flex flex-1 gap-2 sm:max-w-md">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    value={customerSearch}
                    onChange={(e) => setCustomerSearch(e.target.value)}
                    placeholder="Search by name, phone, or city..."
                    className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-xl bg-[#0B1F3A] px-4 py-2 text-xs font-semibold text-white"
                >
                  Search
                </button>
              </form>

              <a
                href="/api/admin/customers/export"
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                <Download className="h-4 w-4" /> Export Customers CSV
              </a>
            </div>

            {editingCustomer && (
              <form
                onSubmit={handleSaveCustomerEdit}
                className="rounded-3xl border border-emerald-200 bg-white p-5 shadow-sm"
              >
                <h3 className="text-sm font-bold text-[#0B1F3A]">
                  Edit Customer: {editingCustomer.full_name}
                </h3>
                <div className="mt-3 grid gap-3 sm:grid-cols-5">
                  <input
                    value={editingCustomer.full_name}
                    onChange={(e) =>
                      setEditingCustomer({ ...editingCustomer, full_name: e.target.value })
                    }
                    className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    placeholder="Full Name"
                  />
                  <input
                    value={editingCustomer.city}
                    onChange={(e) =>
                      setEditingCustomer({ ...editingCustomer, city: e.target.value })
                    }
                    className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    placeholder="City"
                  />
                  <input
                    value={editingCustomer.state}
                    onChange={(e) =>
                      setEditingCustomer({ ...editingCustomer, state: e.target.value })
                    }
                    className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    placeholder="State"
                  />
                  <input
                    value={editingCustomer.email || ""}
                    onChange={(e) =>
                      setEditingCustomer({ ...editingCustomer, email: e.target.value })
                    }
                    className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    placeholder="Email"
                  />
                  <input
                    type="password"
                    minLength={8}
                    value={newCustomerPassword}
                    onChange={(e) => setNewCustomerPassword(e.target.value)}
                    className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    placeholder="New Password (Optional)"
                  />
                </div>
                <div className="mt-3 flex gap-2">
                  <button
                    type="submit"
                    className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white"
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingCustomer(null)}
                    className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            {inspectedCustomer && (
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-[#0B1F3A]">
                    {inspectedCustomer.customer.full_name} — Vehicles &amp; Contacts
                  </h3>
                  <button
                    type="button"
                    onClick={() => setInspectedCustomer(null)}
                    className="text-xs font-semibold text-slate-500 hover:underline"
                  >
                    Close
                  </button>
                </div>
                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  {inspectedCustomer.vehicles.map((v) => (
                    <div key={v.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                      <p className="text-sm font-bold text-[#0B1F3A]">
                        {v.model} ({v.registration_number})
                      </p>
                      <p className="text-xs text-slate-600">
                        QR: {v.qr_uid || "None"} ({v.qr_status || "N/A"})
                      </p>
                      <ul className="mt-2 space-y-1 text-xs text-slate-700">
                        {inspectedCustomer.contacts
                          .filter((c) => c.vehicle_id === v.id)
                          .map((c) => (
                            <li key={c.id}>
                              #{c.priority} {c.name} ({c.relationship}): {c.mobile}
                            </li>
                          ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="overflow-x-auto rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 uppercase text-slate-500">
                  <tr>
                    <th className="py-3 pr-4">Name</th>
                    <th className="py-3 pr-4">Mobile</th>
                    <th className="py-3 pr-4">City / State</th>
                    <th className="py-3 pr-4">Vehicles</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {customers.map((c) => (
                    <tr key={c.id}>
                      <td className="py-3 pr-4 font-semibold text-[#0B1F3A]">{c.full_name}</td>
                      <td className="py-3 pr-4 font-mono">{c.mobile}</td>
                      <td className="py-3 pr-4">
                        {c.city}, {c.state}
                      </td>
                      <td className="py-3 pr-4">
                        {c.vehicle_count} vehicles ({c.active_qr_count} active QRs)
                      </td>
                      <td className="py-3 pr-4">
                        <span
                          className={`rounded-full px-2.5 py-0.5 font-semibold ${
                            c.is_blocked
                              ? "bg-red-100 text-red-700"
                              : "bg-emerald-100 text-emerald-800"
                          }`}
                        >
                          {c.is_blocked ? "Blocked" : "Active"}
                        </span>
                      </td>
                      <td className="py-3">
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => handleInspectCustomer(c.id)}
                            className="rounded-lg border border-slate-300 px-2.5 py-1 font-semibold text-[#0B1F3A]"
                          >
                            View Vehicles
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingCustomer(c)}
                            className="rounded-lg border border-slate-300 px-2.5 py-1 font-semibold text-slate-700"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleBlockCustomer(c)}
                            className={`rounded-lg px-2.5 py-1 font-semibold text-white ${
                              c.is_blocked ? "bg-emerald-600" : "bg-red-600"
                            }`}
                          >
                            {c.is_blocked ? "Unblock" : "Block"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* PRICING, WEBSITE CONTENT, FAQS & COUPONS */}
        {tab === "cms" && cms && (
          <div className="space-y-8">
            {/* Edit Pricing Plans */}
            <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-bold text-[#0B1F3A]">Edit Pricing Plans</h2>
              <div className="mt-4 grid gap-4 md:grid-cols-3">
                {cms.plans.map((plan) => (
                  <PlanEditorCard key={plan.id} plan={plan} onSave={handleSavePlan} />
                ))}
              </div>
            </section>

            {/* Website Settings & UPI Config */}
            <form
              onSubmit={handleSaveSettings}
              className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <h2 className="text-lg font-bold text-[#0B1F3A]">
                Manage Website Content &amp; UPI Payment Details
              </h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {Object.entries(settingsDraft).map(([key, val]) => (
                  <div key={key} className={key === "emergency_disclaimer" ? "sm:col-span-2" : ""}>
                    <label className="block text-xs font-semibold uppercase text-slate-600">
                      {key.replace(/_/g, " ")}
                    </label>
                    <input
                      type="text"
                      value={val}
                      onChange={(e) =>
                        setSettingsDraft((prev) => ({ ...prev, [key]: e.target.value }))
                      }
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                ))}
              </div>
              <button
                type="submit"
                className="mt-5 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-semibold text-white"
              >
                Save Website Settings
              </button>
            </form>

            {/* Manage FAQs */}
            <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-bold text-[#0B1F3A]">Manage FAQs</h2>
              <form onSubmit={handleCreateFaq} className="mt-4 grid gap-3 sm:grid-cols-12">
                <input
                  required
                  placeholder="Question"
                  value={newFaq.question}
                  onChange={(e) => setNewFaq({ ...newFaq, question: e.target.value })}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm sm:col-span-4"
                />
                <input
                  required
                  placeholder="Answer"
                  value={newFaq.answer}
                  onChange={(e) => setNewFaq({ ...newFaq, answer: e.target.value })}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm sm:col-span-6"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-[#0B1F3A] px-4 py-2 text-xs font-semibold text-white sm:col-span-2"
                >
                  Add FAQ
                </button>
              </form>

              <div className="mt-4 space-y-2">
                {cms.faqs.map((faq) => (
                  <div
                    key={faq.id}
                    className="flex items-start justify-between gap-4 rounded-xl border border-slate-200 p-3 text-xs"
                  >
                    <div>
                      <p className="font-bold text-[#0B1F3A]">{faq.question}</p>
                      <p className="mt-0.5 text-slate-600">{faq.answer}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteFaq(faq.id)}
                      className="rounded-lg bg-red-50 px-2.5 py-1 font-semibold text-red-600"
                    >
                      Delete
                    </button>
                  </div>
                ))}
              </div>
            </section>

            {/* Manage Coupons */}
            <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-bold text-[#0B1F3A]">Manage Discount Coupons</h2>
              <form onSubmit={handleCreateCoupon} className="mt-4 grid gap-3 sm:grid-cols-5">
                <input
                  required
                  placeholder="Code (e.g. SAVE100)"
                  value={newCoupon.code}
                  onChange={(e) =>
                    setNewCoupon({ ...newCoupon, code: e.target.value.toUpperCase() })
                  }
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm uppercase"
                />
                <select
                  value={newCoupon.discount_type}
                  onChange={(e) =>
                    setNewCoupon({
                      ...newCoupon,
                      discount_type: e.target.value as "flat" | "percent",
                    })
                  }
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="flat">Flat (₹)</option>
                  <option value="percent">Percent (%)</option>
                </select>
                <input
                  type="number"
                  required
                  value={newCoupon.discount_value}
                  onChange={(e) =>
                    setNewCoupon({ ...newCoupon, discount_value: Number(e.target.value) })
                  }
                  placeholder="Value"
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  type="number"
                  required
                  value={newCoupon.min_order_amount}
                  onChange={(e) =>
                    setNewCoupon({ ...newCoupon, min_order_amount: Number(e.target.value) })
                  }
                  placeholder="Min Order ₹"
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white"
                >
                  Create Coupon
                </button>
              </form>

              <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {cms.coupons.map((cp) => (
                  <div
                    key={cp.id}
                    className="flex items-center justify-between rounded-xl border border-slate-200 p-3 text-xs"
                  >
                    <div>
                      <p className="font-mono font-bold text-[#0B1F3A]">{cp.code}</p>
                      <p className="text-slate-600">
                        {cp.discount_type === "flat"
                          ? `₹${cp.discount_value} OFF`
                          : `${cp.discount_value}% OFF`}{" "}
                        • Uses: {cp.used_count}/{cp.max_uses}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleCoupon(cp.id, cp.is_active)}
                      className={`rounded-lg px-2.5 py-1 font-semibold text-white ${
                        cp.is_active ? "bg-emerald-600" : "bg-slate-400"
                      }`}
                    >
                      {cp.is_active ? "Active" : "Disabled"}
                    </button>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}

function PlanEditorCard({
  plan,
  onSave,
}: {
  plan: AdminCmsData["plans"][number];
  onSave: (plan: AdminCmsData["plans"][number], price: number, desc: string) => Promise<void>;
}) {
  const [price, setPrice] = useState(plan.price_inr);
  const [desc, setDesc] = useState(plan.description);

  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
      <p className="text-sm font-extrabold text-[#0B1F3A]">{plan.name}</p>
      <div className="mt-2 space-y-2">
        <label className="block text-[11px] font-semibold uppercase text-slate-500">
          Price (INR ₹)
        </label>
        <input
          type="number"
          value={price}
          onChange={(e) => setPrice(Number(e.target.value))}
          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-sm font-bold"
        />
        <label className="block text-[11px] font-semibold uppercase text-slate-500">
          Description
        </label>
        <input
          type="text"
          value={desc}
          onChange={(e) => setDesc(e.target.value)}
          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs"
        />
        <button
          type="button"
          onClick={() => onSave(plan, price, desc)}
          className="w-full rounded-xl bg-[#0B1F3A] py-2 text-xs font-semibold text-white hover:bg-[#132d52]"
        >
          Update {plan.name}
        </button>
      </div>
    </div>
  );
}
