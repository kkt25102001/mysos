import { NextResponse } from "next/server";
import { getDb, queryOne } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";

export async function GET() {
  try {
    await ensureSeeded();
    const db = await getDb();
    const row = await queryOne<{ ok: number }>(db, "SELECT 1 AS ok");
    return NextResponse.json({ status: "ok", db: row?.ok === 1 });
  } catch (err) {
    console.error("Healthcheck error:", err);
    return NextResponse.json({ status: "error" }, { status: 500 });
  }
}
