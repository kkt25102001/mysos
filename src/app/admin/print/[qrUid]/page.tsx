import Link from "next/link";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import PrintTriggerButton from "@/components/PrintTriggerButton";
import { getAdminSession } from "@/lib/auth";
import { getDb, queryOne } from "@/lib/db";
import { buildPublicQrUrl, generateQrDataUrl } from "@/lib/qr";

export const dynamic = "force-dynamic";

export default async function AdminPrintStickerPage({
  params,
}: {
  params: Promise<{ qrUid: string }>;
}) {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");

  const { qrUid } = await params;
  const db = await getDb();
  const row = await queryOne<{
    qr_uid: string;
    status: string;
    model: string;
    registration_number: string;
    owner_name: string;
    city: string;
    state: string;
  }>(
    db,
    `SELECT qr.qr_uid, qr.status, v.model, v.registration_number, v.owner_name, u.city, u.state
     FROM qr_codes qr
     JOIN vehicles v ON v.id = qr.vehicle_id
     JOIN users u ON u.id = qr.user_id
     WHERE qr.qr_uid = ?`,
    [qrUid]
  );

  if (!row) {
    return (
      <div className="p-10 text-center">
        <p className="text-lg font-bold text-red-600">QR Sticker not found.</p>
        <Link href="/admin" className="mt-4 inline-block text-sm underline">
          Back to Admin
        </Link>
      </div>
    );
  }

  const hdrs = await headers();
  const host = hdrs.get("host") || "localhost:3000";
  const proto = hdrs.get("x-forwarded-proto") || "http";
  const url = buildPublicQrUrl(row.qr_uid, `${proto}://${host}`);
  const dataUrl = await generateQrDataUrl(url);

  return (
    <div className="min-h-screen bg-slate-100 p-8 print:bg-white print:p-0">
      <div className="no-print mx-auto mb-6 flex max-w-xl items-center justify-between">
        <Link href="/admin" className="text-sm font-semibold text-[#0B1F3A] hover:underline">
          ← Back to Admin Panel
        </Link>
        <PrintTriggerButton />
      </div>

      <div className="mx-auto max-w-md overflow-hidden rounded-3xl border-4 border-[#0B1F3A] bg-white text-center shadow-xl print:shadow-none">
        <div className="bg-[#0B1F3A] px-6 py-5 text-white">
          <p className="text-sm font-extrabold tracking-widest text-emerald-400">MYSOS</p>
          <p className="mt-0.5 text-xs font-bold uppercase tracking-widest text-slate-200">
            IN CASE OF EMERGENCY
          </p>
          <h1 className="mt-1 text-2xl font-extrabold">SCAN FOR FAMILY CONTACTS</h1>
        </div>

        <div className="p-8">
          <img src={dataUrl} alt={row.qr_uid} className="mx-auto h-64 w-64" />
          <p className="mt-4 font-mono text-2xl font-extrabold text-[#0B1F3A]">
            QR ID: {row.qr_uid}
          </p>
          <p className="mt-2 text-sm font-bold text-slate-700">
            {row.model} • {row.registration_number}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {row.city}, {row.state}
          </p>
          <div className="mt-5 rounded-xl bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-800">
            MYSOS • Contact: 9408924916 • Dwarka
          </div>
          <p className="mt-2 break-all text-[10px] text-slate-400">{url}</p>
        </div>
      </div>
    </div>
  );
}
