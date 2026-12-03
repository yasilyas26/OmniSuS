import { NextResponse } from "next/server";
import { z } from "zod";

import { env } from "@/env";
import { askChatbot, signReply, verifyReply } from "@/server/chatbot";

export const dynamic = "force-dynamic";

const MAX_HISTORY = 12;
const MAX_TOTAL_CHARS = 6000;
const RATE_LIMIT = 20; // pesan per IP per menit
const WINDOW_MS = 60_000;

const bodySchema = z.object({
  locale: z.enum(["id", "en"]).default("id"),
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().trim().min(1).max(1500),
        sig: z.string().max(100).optional(),
      }),
    )
    .min(1)
    .max(40),
});

// Pembatas sederhana per instance; cukup untuk menahan spam dasar di endpoint publik.
const hits = new Map<string, { count: number; reset: number }>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = hits.get(ip);
  if (!entry || entry.reset < now) {
    hits.set(ip, { count: 1, reset: now + WINDOW_MS });
    if (hits.size > 5000) hits.clear();
    return false;
  }
  entry.count += 1;
  return entry.count > RATE_LIMIT;
}

/** Chatbot publik landing page: n8n lebih dulu, cadangan LLM langsung (server/chatbot.ts). */
/** Hanya terima permintaan dari situs sendiri, supaya endpoint tidak dipakai pihak lain sebagai LLM gratis. */
function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  const allowed = new Set([new URL(env.APP_URL).origin, new URL(env.BETTER_AUTH_URL).origin]);
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (host) allowed.add(`https://${host}`).add(`http://${host}`);
  return allowed.has(origin);
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ message: "Asal permintaan tidak diizinkan." }, { status: 403 });
  }

  const ip =
    request.headers.get("x-real-ip") ??
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "local";
  if (isRateLimited(ip)) {
    return NextResponse.json(
      { message: "Terlalu banyak pesan, coba lagi sebentar." },
      { status: 429 },
    );
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ message: "Permintaan tidak valid." }, { status: 400 });
  }

  const { locale } = parsed.data;
  // Pesan "assistant" hanya dipercaya bila tanda tangannya cocok (dibuat server); sisanya dibuang
  // supaya riwayat tidak bisa dipalsukan untuk menyuntikkan "jawaban" palsu ke model.
  const history = parsed.data.messages
    .filter((m) => m.role === "user" || (m.sig !== undefined && verifyReply(m.content, m.sig)))
    .map(({ role, content }) => ({ role, content }))
    .slice(-MAX_HISTORY);
  const last = history.at(-1);
  if (!last || last.role !== "user" || last.content.length > 500) {
    return NextResponse.json(
      { message: "Pesan tidak valid (maks. 500 karakter)." },
      { status: 400 },
    );
  }
  if (history.reduce((total, m) => total + m.content.length, 0) > MAX_TOTAL_CHARS) {
    history.splice(0, history.length - 1);
  }

  const result = await askChatbot(history, locale);
  if (!result) {
    return NextResponse.json({ message: "Chatbot sedang tidak tersedia." }, { status: 503 });
  }
  return NextResponse.json({ reply: result.reply, sig: signReply(result.reply) });
}
