"use client";

import { MessageCircle, Send, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import type { Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

type Message = { role: "user" | "assistant"; content: string; sig?: string };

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
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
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
      const data = (await response.json()) as { reply?: string; sig?: string; message?: string };
      setMessages([
        ...next,
        response.ok && data.reply
          ? { role: "assistant", content: data.reply, sig: data.sig }
          : { role: "assistant", content: data.message ?? t.error },
      ]);
    } catch {
      setMessages([...next, { role: "assistant", content: t.error }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed right-4 bottom-4 z-50 flex flex-col items-end gap-3 sm:right-6 sm:bottom-6">
      <section
        aria-label={t.title}
        aria-hidden={!open}
        inert={!open}
        className={cn(
          "bg-background flex h-[28rem] max-h-[75vh] w-[calc(100vw-2rem)] max-w-sm origin-bottom-right flex-col overflow-hidden rounded-3xl border shadow-2xl",
          "transition-[opacity,transform,filter] duration-500 ease-[cubic-bezier(0.32,1.25,0.5,1)] motion-reduce:transition-none",
          open
            ? "translate-y-0 scale-100 opacity-100 blur-0"
            : "pointer-events-none translate-y-4 scale-75 opacity-0 blur-sm",
        )}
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
          {loading && (
            <div
              data-role="assistant"
              role="status"
              aria-label={t.typing}
              className="chat-bubble-in bg-muted flex w-fit items-center gap-1 rounded-[1.25rem] rounded-bl-md px-4 py-3"
            >
              {[0, 1, 2].map((dot) => (
                <span
                  key={dot}
                  className="chat-typing-dot bg-muted-foreground size-2 rounded-full"
                  style={{ animationDelay: `${dot * 150}ms` }}
                />
              ))}
            </div>
          )}
        </div>

        <form onSubmit={send} className="flex gap-2 border-t p-3">
          <input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder={t.placeholder}
            maxLength={500}
            aria-label={t.placeholder}
            className="bg-background focus-visible:ring-ring flex-1 rounded-full border px-4 py-2 text-sm transition-shadow outline-none focus-visible:ring-2"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            aria-label={t.send}
            className="bg-primary text-primary-foreground flex size-9 shrink-0 items-center justify-center rounded-full transition-[transform,opacity] duration-200 active:scale-90 disabled:scale-90 disabled:opacity-40"
          >
            <Send className="size-4" />
          </button>
        </form>
      </section>

      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label={open ? t.close : t.open}
        aria-expanded={open}
        className="bg-primary text-primary-foreground relative flex size-14 items-center justify-center rounded-full shadow-lg transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:scale-105 active:scale-90"
      >
        <MessageCircle
          className={cn(
            "absolute size-6 transition-all duration-300",
            open ? "scale-50 rotate-90 opacity-0" : "scale-100 rotate-0 opacity-100",
          )}
        />
        <X
          className={cn(
            "absolute size-6 transition-all duration-300",
            open ? "scale-100 rotate-0 opacity-100" : "scale-50 -rotate-90 opacity-0",
          )}
        />
      </button>
    </div>
  );
}

function Bubble({ role, children }: { role: Message["role"]; children: React.ReactNode }) {
  return (
    <div
      data-role={role}
      className={cn(
        "chat-bubble-in w-fit max-w-[80%] rounded-[1.25rem] px-3.5 py-2 whitespace-pre-wrap",
        role === "user"
          ? "bg-primary text-primary-foreground ml-auto rounded-br-md"
          : "bg-muted rounded-bl-md",
      )}
    >
      {children}
    </div>
  );
}
