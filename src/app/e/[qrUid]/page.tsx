import crypto from "node:crypto";
import Link from "next/link";
import { headers } from "next/headers";
import { ShieldAlert } from "lucide-react";
import PublicEmergencyClient from "@/components/PublicEmergencyClient";
import StickerActivationClient from "@/components/StickerActivationClient";
import { parseDeviceType } from "@/lib/constants";
import { execute, getDb, queryAll, queryOne } from "@/lib/db";
import { checkRateLimit } from "@/lib/rate-limit";
import { ensureSeeded } from "@/lib/seed";

export const dynamic = "force-dynamic";

export default async function PublicEmergencyProfilePage({
  params,
}: {
  params: Promise<{ qrUid: string }>;
}) {
  await ensureSeeded();
  const { qrUid } = await params;
  const db = await getDb();

  const row = await queryOne<{
    qr_code_id: number;
    qr_uid: string;
    status: string;
    vehicle_id: number;
    owner_name: string;
    registration_number: string;
    model: string;
    vehicle_type: string;
    blood_group: string | null;
    emergency_instructions: string | null;
    city: string;
    state: string;
    is_blocked: number;
    show_owner_name: number;
    show_vehicle_number: number;
    show_phone_numbers: number;
    mask_phone_digits: number;
    show_whatsapp_buttons: number;
    show_blood_group: number;
    show_city_state: number;
  }>(
    db,
    `SELECT qr.id AS qr_code_id, qr.qr_uid, qr.status, qr.vehicle_id,
            v.owner_name, v.registration_number, v.model, v.vehicle_type,
            v.blood_group, v.emergency_instructions,
            u.city, u.state, u.is_blocked,
            cs.show_owner_name, cs.show_vehicle_number, cs.show_phone_numbers,
            cs.mask_phone_digits, cs.show_whatsapp_buttons, cs.show_blood_group, cs.show_city_state
     FROM qr_codes qr
     JOIN vehicles v ON v.id = qr.vehicle_id
     JOIN users u ON u.id = qr.user_id
     JOIN customer_settings cs ON cs.user_id = u.id
     WHERE qr.qr_uid = ?
     LIMIT 1`,
    [qrUid]
  );

  if (!row) {
    // Check if qrUid is an unactivated / blocked pre-printed physical sticker in qr_inventory
    const inv = await queryOne<{
      serial_number: string;
      qr_uid: string;
      status: string;
      replaced_by_qr_uid: string | null;
    }>(
      db,
      "SELECT serial_number, qr_uid, status, replaced_by_qr_uid FROM qr_inventory WHERE qr_uid = ? LIMIT 1",
      [qrUid]
    );

    if (inv && ["available", "reserved", "sold"].includes(inv.status)) {
      return <StickerActivationClient qrUid={inv.qr_uid} serialNumber={inv.serial_number} />;
    }

    if (inv && ["blocked", "damaged"].includes(inv.status)) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4">
          <div className="max-w-md rounded-3xl border border-red-200 bg-white p-8 text-center shadow-sm">
            <ShieldAlert className="mx-auto h-12 w-12 text-red-500" />
            <h1 className="mt-4 text-xl font-extrabold text-[#0B1F3A]">
              Sticker {inv.status === "blocked" ? "Blocked" : "Damaged"}
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              Pre-printed sticker <span className="font-mono font-bold">{inv.serial_number}</span> (
              {inv.qr_uid}) has been marked <span className="font-semibold uppercase">{inv.status}</span>.
              {inv.replaced_by_qr_uid ? ` Replaced by QR ${inv.replaced_by_qr_uid}.` : ""}
            </p>
            <Link
              href="/"
              className="mt-6 inline-block rounded-xl bg-[#0B1F3A] px-5 py-2.5 text-xs font-semibold text-white"
            >
              Visit AlertRide Home
            </Link>
          </div>
        </div>
      );
    }

    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4">
        <div className="max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <ShieldAlert className="mx-auto h-12 w-12 text-red-500" />
          <h1 className="mt-4 text-xl font-extrabold text-[#0B1F3A]">QR Profile Not Found</h1>
          <p className="mt-2 text-sm text-slate-600">
            No vehicle emergency profile matches ID <span className="font-mono font-bold">{qrUid}</span>.
          </p>
          <Link
            href="/"
            className="mt-6 inline-block rounded-xl bg-[#0B1F3A] px-5 py-2.5 text-xs font-semibold text-white"
          >
            Go to Smart Emergency QR
          </Link>
        </div>
      </div>
    );
  }

  if (row.is_blocked === 1 || row.status !== "active") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4">
        <div className="max-w-md rounded-3xl border border-amber-200 bg-white p-8 text-center shadow-sm">
          <ShieldAlert className="mx-auto h-12 w-12 text-amber-500" />
          <h1 className="mt-4 text-xl font-extrabold text-[#0B1F3A]">
            QR Sticker Not Active
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Emergency QR <span className="font-mono font-bold">{row.qr_uid}</span> is currently{" "}
            <span className="font-semibold uppercase">{row.status}</span>. Please dial{" "}
            <a href="tel:112" className="font-bold text-red-600 underline">
              112
            </a>{" "}
            for immediate emergency services.
          </p>
          <Link
            href="/"
            className="mt-6 inline-block rounded-xl bg-[#0B1F3A] px-5 py-2.5 text-xs font-semibold text-white"
          >
            Visit Smart Emergency QR
          </Link>
        </div>
      </div>
    );
  }

  // Log internal scan notification safely (rate-limited, no precise location or raw IP stored)
  const reqHeaders = await headers();
  const rawIp =
    reqHeaders.get("cf-connecting-ip") ||
    reqHeaders.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "127.0.0.1";
  const salt = process.env.AUTH_SECRET || "smart-emergency-qr-salt";
  const ipHash = crypto.createHash("sha256").update(`${rawIp}:${salt}`).digest("hex").slice(0, 24);
  const rl = await checkRateLimit("public_qr_scan", `${ipHash}:${row.qr_uid}`, 30, 60 * 1000);
  if (rl.allowed) {
    const { deviceType, summary } = parseDeviceType(reqHeaders.get("user-agent"));
    await execute(
      db,
      `INSERT INTO scan_logs (qr_code_id, qr_uid, vehicle_id, device_type, user_agent_summary, ip_hash)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [row.qr_code_id, row.qr_uid, row.vehicle_id, deviceType, summary, ipHash]
    );
  }

  const contacts = await queryAll<{
    name: string;
    relationship: string;
    mobile: string;
    priority: number;
    whatsapp_enabled: number;
  }>(
    db,
    `SELECT name, relationship, mobile, priority, whatsapp_enabled
     FROM emergency_contacts
     WHERE vehicle_id = ?
     ORDER BY priority ASC, id ASC`,
    [row.vehicle_id]
  );

  const disclaimerRow = await queryOne<{ setting_value: string }>(
    db,
    "SELECT setting_value FROM website_settings WHERE setting_key = 'emergency_disclaimer'"
  );

  return (
    <PublicEmergencyClient
      qrUid={row.qr_uid}
      ownerName={row.show_owner_name ? row.owner_name : null}
      vehicleModel={row.model}
      vehicleType={row.vehicle_type}
      registrationNumber={row.show_vehicle_number ? row.registration_number : null}
      city={row.show_city_state ? row.city : null}
      state={row.show_city_state ? row.state : null}
      bloodGroup={row.show_blood_group ? row.blood_group : null}
      emergencyInstructions={row.emergency_instructions}
      showPhoneNumbers={row.show_phone_numbers === 1}
      contacts={contacts.map((c, idx) => ({
        name: c.name,
        relationship: c.relationship,
        priority: c.priority,
        label:
          idx === 0
            ? "Primary Number"
            : idx === 1
            ? "Secondary Number"
            : `Emergency Contact #${idx + 1}`,
        call_number: row.show_phone_numbers ? c.mobile : null,
        whatsapp_enabled:
          row.show_phone_numbers === 1 &&
          row.show_whatsapp_buttons === 1 &&
          c.whatsapp_enabled === 1,
      }))}
      disclaimer={
        disclaimerRow?.setting_value ||
        "EMERGENCY DISCLAIMER: In case of an accident or medical emergency, always dial 112 or 108 immediately."
      }
    />
  );
}
