"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { FormEvent, useEffect, useRef, useState } from "react";
import { springSoft } from "@/lib/motion";
import { CHAT_SUGGESTIONS } from "@/lib/chatbot-knowledge";

type ProductHit = {
  name: string;
  slug: string;
  weeklyFrom: string;
  href: string;
};

type Message = {
  id: string;
  role: "bot" | "user";
  text: string;
  products?: ProductHit[];
  suggestions?: string[];
};

const WELCOME: Message = {
  id: "welcome",
  role: "bot",
  text: "Kia ora! I’m the Smart Laybuy assistant. Ask about laybuy, payments, delivery — or tell me what gadget you’re after.",
  suggestions: CHAT_SUGGESTIONS.map((s) => s.message),
};

function uid() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function SmartChatbot() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<Message[]>([WELCOME]);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    inputRef.current?.focus();
  }, [open, messages, busy]);

  async function send(text: string) {
    const trimmed = text.trim();
    if (!trimmed || busy) return;

    setInput("");
    setMessages((prev) => [...prev, { id: uid(), role: "user", text: trimmed }]);
    setBusy(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: trimmed }),
      });
      const data = (await res.json()) as {
        reply?: string;
        products?: ProductHit[];
        suggestions?: string[];
        error?: string;
      };

      setMessages((prev) => [
        ...prev,
        {
          id: uid(),
          role: "bot",
          text: data.reply ?? "Sorry — something went wrong. Try again, or email sales@smartlaybuy.com (new orders) or contact@smartlaybuy.com (post-sales).",
          products: data.products,
          suggestions: data.suggestions,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: uid(),
          role: "bot",
          text: "I couldn’t reach the server. Check your connection, or contact us at sales@smartlaybuy.com (new orders), contact@smartlaybuy.com (post-sales), or 09 889 8537.",
        },
      ]);
    } finally {
      setBusy(false);
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    void send(input);
  }

  return (
    <div className="chat-root">
      <AnimatePresence>
      {open && (
        <motion.section
          className="chat-panel"
          aria-label="Smart Laybuy chat"
          initial={{ opacity: 0, y: 16, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.96 }}
          transition={springSoft}
        >
          <header className="flex items-center gap-3 border-b border-[var(--line)] bg-[var(--navy)] px-4 py-3 text-white">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--primary)] text-sm font-extrabold">
              SL
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-extrabold">Smart Assistant</p>
              <p className="truncate text-[11px] text-white/70">Usually replies instantly</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-full p-1.5 text-white/80 transition hover:bg-white/10 hover:text-white"
              aria-label="Close chat"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
              </svg>
            </button>
          </header>

          <div className="flex max-h-[min(58vh,420px)] flex-col gap-3 overflow-y-auto bg-[var(--surface)] px-3 py-3">
            {messages.map((m) => (
              <div key={m.id} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[92%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                    m.role === "user"
                      ? "rounded-br-md bg-[var(--primary)] text-white"
                      : "rounded-bl-md border border-[var(--line)] bg-white/5 text-[var(--ink)]"
                  }`}
                >
                  <p className="whitespace-pre-wrap">{m.text}</p>
                  {m.products && m.products.length > 0 && (
                    <ul className="mt-2 space-y-1.5 border-t border-[var(--line)] pt-2">
                      {m.products.map((p) => (
                        <li key={p.slug}>
                          <Link
                            href={p.href}
                            className="block rounded-lg bg-[var(--surface)] px-2.5 py-2 text-[13px] font-semibold text-[var(--ink)] transition hover:bg-[var(--primary-soft)] hover:text-[var(--accent)]"
                            onClick={() => setOpen(false)}
                          >
                            {p.name}
                            <span className="mt-0.5 block text-[11px] font-medium text-[var(--muted)]">
                              From {p.weeklyFrom}/wk
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                  {m.role === "bot" && m.suggestions && m.suggestions.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {m.suggestions.slice(0, 3).map((s) => (
                        <button
                          key={s}
                          type="button"
                          disabled={busy}
                          onClick={() => void send(s)}
                          className="rounded-full border border-[var(--line)] bg-[var(--surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--ink)] transition hover:border-[var(--primary)] hover:text-[var(--accent)] disabled:opacity-50"
                        >
                          {s.replace(/\?$/, "").slice(0, 36)}
                          {s.length > 36 ? "…" : ""}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {busy && (
              <div className="flex justify-start">
                <div className="rounded-2xl rounded-bl-md border border-[var(--line)] bg-white/5 px-3.5 py-3">
                  <span className="inline-flex gap-1">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--muted)]" />
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--muted)] [animation-delay:120ms]" />
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--muted)] [animation-delay:240ms]" />
                  </span>
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <form onSubmit={onSubmit} className="flex items-center gap-2 border-t border-[var(--line)] bg-transparent p-2.5">
            <input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about laybuy or products…"
              maxLength={500}
              disabled={busy}
              className="h-10 min-w-0 flex-1 rounded-full border border-[var(--line)] bg-[var(--surface)] px-3.5 text-sm text-[var(--ink)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--accent)]"
            />
            <button
              type="submit"
              disabled={busy || !input.trim()}
              aria-label="Send message"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--primary)] text-white transition hover:bg-[var(--primary-hover)] disabled:opacity-40"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                <path d="M4 12l15-7-7 15-2-6-6-2z" strokeLinejoin="round" />
              </svg>
            </button>
          </form>
        </motion.section>
      )}
      </AnimatePresence>

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="chat-launcher"
        aria-expanded={open}
        aria-label={open ? "Close chat" : "Open Smart Laybuy assistant"}
      >
        {open ? (
          <>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
            </svg>
            <span className="chat-launcher-label">Close</span>
          </>
        ) : (
          <>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path
                d="M4 12a8 8 0 0 1 8-8h0a8 8 0 0 1 8 8v5a3 3 0 0 1-3 3h-5a8 8 0 0 1-8-8z"
                strokeLinejoin="round"
              />
              <circle cx="9" cy="12" r="1" fill="currentColor" stroke="none" />
              <circle cx="12" cy="12" r="1" fill="currentColor" stroke="none" />
              <circle cx="15" cy="12" r="1" fill="currentColor" stroke="none" />
            </svg>
            <span className="chat-launcher-label">Chat</span>
          </>
        )}
      </button>
    </div>
  );
}
