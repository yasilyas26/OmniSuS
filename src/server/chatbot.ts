import "server-only";

import { env } from "@/env";

export type ChatMessage = { role: "user" | "assistant"; content: string };

const N8N_TIMEOUT_MS = 20000;
const LLM_TIMEOUT_MS = 30000;

/** Pengetahuan chatbot. Dikirim juga ke n8n supaya isi jawaban sama di kedua jalur. */
export function systemPrompt(locale: string): string {
  const language = locale === "en" ? "English" : "Bahasa Indonesia";
  return `You are the assistant on the OmniSUS landing page. Answer in ${language}, briefly (max ~120 words), friendly and accurate.

About OmniSUS:
- A web app for Indonesian MSMEs (UMKM) to measure the usability of the digital systems they use with the System Usability Scale (SUS): 10 statements, 1–5 Likert scale, final score 0–100.
- The business owner registers, opens an assessment period, and invites employees by link. Owner and employees fill the questionnaire; the final score combines both (owner weighted, employees averaged) once the minimum number of employee responses is met.
- Results show the score, grade/category (e.g. acceptable / marginal / not acceptable), per-item details, and history across periods.
- Employee answers are anonymous to the owner; only aggregates are shown. Public landing stats are aggregates only.
- Getting started: click "Mulai sekarang" / "Get started" to sign up as an owner, or "Masuk" / "Sign in".

Rules: only answer about OmniSUS, SUS, and system usability for MSMEs. If unsure or asked something unrelated, say so politely and steer back. Never invent prices, contacts, or features not listed here.`;
}

/** Jalur utama: webhook n8n (yang memanggil LLM). Mengembalikan null bila tidak aktif atau gagal. */
async function askN8n(messages: ChatMessage[], locale: string): Promise<string | null> {
  if (!env.N8N_CHAT_WEBHOOK_URL) return null;
  try {
    const response = await fetch(env.N8N_CHAT_WEBHOOK_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(env.N8N_WEBHOOK_SECRET ? { "x-api-key": env.N8N_WEBHOOK_SECRET } : {}),
      },
      body: JSON.stringify({ locale, system: systemPrompt(locale), messages }),
      signal: AbortSignal.timeout(N8N_TIMEOUT_MS),
    });
    if (!response.ok) {
      console.error(`Chatbot n8n gagal: HTTP ${response.status}`);
      return null;
    }
    const data = (await response.json()) as { reply?: unknown };
    return typeof data.reply === "string" && data.reply.trim() ? data.reply.trim() : null;
  } catch (error) {
    console.error("Chatbot n8n tidak terjangkau:", error instanceof Error ? error.message : error);
    return null;
  }
}

/** Cadangan: aplikasi memanggil LLM sendiri (API kompatibel OpenAI). */
async function askLlmDirect(messages: ChatMessage[], locale: string): Promise<string | null> {
  if (!env.LLM_API_KEY) {
    console.error("Chatbot: n8n tidak tersedia dan LLM_API_KEY belum diisi.");
    return null;
  }
  try {
    const response = await fetch(env.LLM_API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${env.LLM_API_KEY}` },
      body: JSON.stringify({
        model: env.LLM_MODEL,
        temperature: 0.3,
        max_tokens: 400,
        messages: [{ role: "system", content: systemPrompt(locale) }, ...messages],
      }),
      signal: AbortSignal.timeout(LLM_TIMEOUT_MS),
    });
    if (!response.ok) {
      console.error(`Chatbot LLM gagal: HTTP ${response.status}`);
      return null;
    }
    const data = (await response.json()) as { choices?: { message?: { content?: unknown } }[] };
    const reply = data.choices?.[0]?.message?.content;
    return typeof reply === "string" && reply.trim() ? reply.trim() : null;
  } catch (error) {
    console.error("Chatbot LLM tidak terjangkau:", error instanceof Error ? error.message : error);
    return null;
  }
}

/** Pakai n8n bila aktif dan menjawab; bila tidak, aplikasi memanggil LLM langsung. */
export async function askChatbot(
  messages: ChatMessage[],
  locale: string,
): Promise<{ reply: string; source: "n8n" | "direct" } | null> {
  const viaN8n = await askN8n(messages, locale);
  if (viaN8n) return { reply: viaN8n, source: "n8n" };
  const direct = await askLlmDirect(messages, locale);
  return direct ? { reply: direct, source: "direct" } : null;
}
