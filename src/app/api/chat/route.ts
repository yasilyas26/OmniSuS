import { NextResponse } from "next/server";
import { z } from "zod";

import { askChatbot } from "@/server/chatbot";

export const dynamic = "force-dynamic";

const MAX_HISTORY = 12;
const RATE_LIMIT = 20; // pesan per IP per menit
const WINDOW_MS = 60_000;

const bodySchema = z.object({
  locale: z.enum(["id", "en"]).default("id"),
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().trim().min(1).max(1000),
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
export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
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

  const { locale, messages } = parsed.data;
  const result = await askChatbot(messages.slice(-MAX_HISTORY), locale);
  if (!result) {
    return NextResponse.json({ message: "Chatbot sedang tidak tersedia." }, { status: 503 });
  }
  return NextResponse.json(result);
}
