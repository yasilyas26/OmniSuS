"use client";

import { MessageCircle, Send, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import type { Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

type Message = { role: "user" | "assistant"; content: string };

const TEXT = {
  id: {
    title: "Asisten OmniSUS",
    open: "Buka chat",
    close: "Tutup chat",
    greeting: "Halo! Ada yang ingin ditanyakan tentang OmniSUS atau skor SUS?",
    placeholder: "Tulis pertanyaan…",
    send: "Kirim",
    typing: "Mengetik…",
    error: "Maaf, chatbot sedang tidak tersedia. Coba lagi nanti.",
  },
  en: {
    title: "OmniSUS Assistant",
    open: "Open chat",
    close: "Close chat",
    greeting: "Hi! Any questions about OmniSUS or SUS scores?",
    placeholder: "Type a question…",
    send: "Send",
    typing: "Typing…",
    error: "Sorry, the chatbot is unavailable right now. Please try again later.",
  },
} as const;

export function ChatWidget({ locale }: { locale: Locale }) {
  const t = TEXT[locale];
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [messages, loading, open]);

  async function send(event: React.FormEvent) {
    event.preventDefault();
    const content = input.trim();
    if (!content || loading) return;

    const next: Message[] = [...messages, { role: "user", content }];
    setMessages(next);
    setInput("");
    setLoading(true);
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locale, messages: next }),
      });
      const data = (await response.json()) as { reply?: string; message?: string };
      const reply = response.ok && data.reply ? data.reply : (data.message ?? t.error);
      setMessages([...next, { role: "assistant", content: reply }]);
    } catch {
      setMessages([...next, { role: "assistant", content: t.error }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed right-4 bottom-4 z-50 flex flex-col items-end gap-3 sm:right-6 sm:bottom-6">
      {open && (
        <section
          aria-label={t.title}
          className="bg-background flex h-[28rem] max-h-[75vh] w-[calc(100vw-2rem)] max-w-sm flex-col overflow-hidden rounded-2xl border shadow-xl"
        >
          <header className="bg-primary text-primary-foreground flex items-center justify-between px-4 py-3">
            <h2 className="text-sm font-semibold">{t.title}</h2>
            <button type="button" onClick={() => setOpen(false)} aria-label={t.close}>
              <X className="size-4" />
            </button>
          </header>

          <div
            ref={listRef}
            className="flex-1 space-y-2 overflow-y-auto p-4 text-sm"
            aria-live="polite"
          >
            <Bubble role="assistant">{t.greeting}</Bubble>
            {messages.map((message, index) => (
              <Bubble key={index} role={message.role}>
                {message.content}
              </Bubble>
            ))}
            {loading && <p className="text-muted-foreground text-xs">{t.typing}</p>}
          </div>

          <form onSubmit={send} className="flex gap-2 border-t p-3">
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder={t.placeholder}
              maxLength={1000}
              aria-label={t.placeholder}
              className="bg-background focus-visible:ring-ring flex-1 rounded-md border px-3 py-2 text-sm outline-none focus-visible:ring-2"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label={t.send}
              className="bg-primary text-primary-foreground rounded-md px-3 disabled:opacity-50"
            >
              <Send className="size-4" />
            </button>
          </form>
        </section>
      )}

      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label={open ? t.close : t.open}
        aria-expanded={open}
        className="bg-primary text-primary-foreground flex size-14 items-center justify-center rounded-full shadow-lg transition hover:scale-105"
      >
        {open ? <X className="size-6" /> : <MessageCircle className="size-6" />}
      </button>
    </div>
  );
}

function Bubble({ role, children }: { role: Message["role"]; children: React.ReactNode }) {
  return (
    <div
      className={cn(
        "max-w-[85%] rounded-2xl px-3 py-2 whitespace-pre-wrap",
        role === "user" ? "bg-primary text-primary-foreground ml-auto" : "bg-muted",
      )}
    >
      {children}
    </div>
  );
}
