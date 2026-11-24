import { timingSafeEqual } from "node:crypto";

import { NextResponse } from "next/server";

import { env } from "@/env";
import { findPendingReminders } from "@/features/survey/repository";

export const dynamic = "force-dynamic";

function isAuthorized(request: Request): boolean {
  if (!env.N8N_WEBHOOK_SECRET) return false;
  const given = Buffer.from(request.headers.get("x-api-key") ?? "");
  const expected = Buffer.from(env.N8N_WEBHOOK_SECRET);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/**
 * Daftar anggota yang belum mengirim final di periode terbuka. Dipanggil terjadwal oleh n8n
 * (Schedule Trigger) untuk mengirim pengingat; berjalan di dunia nyata, bukan saat web dibuka.
 */
export async function GET(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const rows = await findPendingReminders();
  const link = `${env.APP_URL}/penilaian`;
  return NextResponse.json({
    reminders: rows.map((row) => ({ ...row, openedAt: row.openedAt.toISOString(), link })),
  });
}
