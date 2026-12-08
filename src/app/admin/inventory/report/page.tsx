import Link from "next/link";
import { redirect } from "next/navigation";
import PrintTriggerButton from "@/components/PrintTriggerButton";
import { getAdminSession } from "@/lib/auth";
import { getDb, queryAll } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function AdminInventoryReportPage() {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");

  const db = await getDb();

  const statusRows = await queryAll<{ status: string; cnt: number }>(
    db,
    "SELECT status, COUNT(*) AS cnt FROM qr_inventory GROUP BY status ORDER BY status ASC"
  );

  const batchRows = await queryAll<{
    batch_code: string;
    total: number;
    available: number;
    activated: number;
    blocked_or_damaged: number;
  }>(
    db,
    `SELECT batch_code,
            COUNT(*) AS total,
            SUM(CASE WHEN status = 'available' THEN 1 ELSE 0 END) AS available,
            SUM(CASE WHEN status = 'activated' THEN 1 ELSE 0 END) AS activated,
            SUM(CASE WHEN status IN ('blocked', 'damaged') THEN 1 ELSE 0 END) AS blocked_or_damaged
     FROM qr_inventory
     GROUP BY batch_code
     ORDER BY MIN(id) DESC`
  );

  const items = await queryAll<{
    serial_number: string;
    qr_uid: string;
    batch_code: string;
    status: string;
    order_number: string | null;
    customer_name: string | null;
    registration_number: string | null;
    activated_at: string | null;
  }>(
    db,
    `SELECT i.serial_number, i.qr_uid, i.batch_code, i.status,
            o.order_number, u.full_name AS customer_name, v.registration_number, i.activated_at
     FROM qr_inventory i
     LEFT JOIN orders o ON o.id = i.assigned_order_id
     LEFT JOIN users u ON u.id = i.user_id
     LEFT JOIN vehicles v ON v.id = i.vehicle_id
     ORDER BY i.id ASC
     LIMIT 1000`
  );

  const totalStickers = statusRows.reduce((acc, r) => acc + r.cnt, 0);

  return (
    <div className="min-h-screen bg-slate-100 p-6 print:bg-white print:p-0">
      <div className="no-print mx-auto mb-6 flex max-w-6xl items-center justify-between">
        <Link href="/admin" className="text-sm font-semibold text-[#0B1F3A] hover:underline">
          ← Back to Admin Dashboard
        </Link>
        <PrintTriggerButton />
      </div>

      <div className="mx-auto max-w-6xl space-y-6 rounded-3xl border border-slate-200 bg-white p-8 shadow-sm print:border-0 print:shadow-none">
        <div className="flex flex-wrap items-start justify-between border-b border-slate-200 pb-4">
          <div>
            <h1 className="text-2xl font-extrabold text-[#0B1F3A]">
              Smart Emergency QR — Sticker Inventory Report
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              Generated on {new Date().toISOString().slice(0, 19).replace("T", " ")} UTC • By{" "}
              {session.admin.full_name}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs font-bold uppercase text-slate-500">Total Stickers</p>
            <p className="text-3xl font-extrabold text-emerald-700">{totalStickers}</p>
          </div>
        </div>

        {/* Status Summary */}
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
          {["available", "reserved", "sold", "activated", "blocked", "damaged"].map((st) => {
            const count = statusRows.find((r) => r.status === st)?.cnt ?? 0;
            return (
              <div key={st} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <p className="text-[10px] font-bold uppercase text-slate-500">{st}</p>
                <p className="mt-0.5 text-xl font-extrabold text-[#0B1F3A]">{count}</p>
              </div>
            );
          })}
        </div>

        {/* Batch Breakdown */}
        <div>
          <h2 className="text-sm font-bold uppercase tracking-wider text-[#0B1F3A]">
            Batch Breakdown
          </h2>
          <table className="mt-2 w-full text-left text-xs">
            <thead className="border-b border-slate-200 uppercase text-slate-500">
              <tr>
                <th className="py-2 pr-4">Batch Code</th>
                <th className="py-2 pr-4">Total</th>
                <th className="py-2 pr-4">Available</th>
                <th className="py-2 pr-4">Activated</th>
                <th className="py-2">Blocked / Damaged</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {batchRows.map((b) => (
                <tr key={b.batch_code}>
                  <td className="py-2 pr-4 font-mono font-bold">{b.batch_code}</td>
                  <td className="py-2 pr-4">{b.total}</td>
                  <td className="py-2 pr-4">{b.available}</td>
                  <td className="py-2 pr-4">{b.activated}</td>
                  <td className="py-2">{b.blocked_or_damaged}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Detailed Sticker Ledger */}
        <div>
          <h2 className="text-sm font-bold uppercase tracking-wider text-[#0B1F3A]">
            Sticker Ledger ({items.length})
          </h2>
          <table className="mt-2 w-full text-left text-[11px]">
            <thead className="border-b border-slate-200 uppercase text-slate-500">
              <tr>
                <th className="py-2 pr-3">Serial</th>
                <th className="py-2 pr-3">QR UID</th>
                <th className="py-2 pr-3">Batch</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2 pr-3">Order</th>
                <th className="py-2 pr-3">Customer / Vehicle</th>
                <th className="py-2">Activated At</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((i) => (
                <tr key={i.serial_number}>
                  <td className="py-1.5 pr-3 font-mono font-semibold">{i.serial_number}</td>
                  <td className="py-1.5 pr-3 font-mono">{i.qr_uid}</td>
                  <td className="py-1.5 pr-3 font-mono">{i.batch_code}</td>
                  <td className="py-1.5 pr-3 font-semibold uppercase">{i.status}</td>
                  <td className="py-1.5 pr-3 font-mono">{i.order_number || "-"}</td>
                  <td className="py-1.5 pr-3">
                    {i.customer_name
                      ? `${i.customer_name} (${i.registration_number || ""})`
                      : "-"}
                  </td>
                  <td className="py-1.5 text-slate-500">{i.activated_at || "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
