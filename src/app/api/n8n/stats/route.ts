import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";

import { env } from "@/env";
import { queryOverview } from "@/features/public-stats";

export const dynamic = "force-dynamic";

function isAuthorized(request: Request): boolean {
  if (!env.N8N_WEBHOOK_SECRET) return false;
  const given = Buffer.from(request.headers.get("x-api-key") ?? "");
  const expected = Buffer.from(env.N8N_WEBHOOK_SECRET);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/**
 * Ringkasan agregat seluruh UMKM yang sudah dinilai. Dipanggil terjadwal oleh n8n
 * (workflow umkm-monitoring) sebagai sumber data pemantauan. Hanya agregat, tanpa data per UMKM.
 */
export async function GET(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const overview = await queryOverview();
  const avg = overview?.avg_score == null ? null : Math.round(Number(overview.avg_score));
  return NextResponse.json({
    id: 1,
    status: "ok",
    businesses: overview?.businesses ?? 0,
    respondents: overview?.respondents ?? 0,
    total_skor: avg,
  });
}
