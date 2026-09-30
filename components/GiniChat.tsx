"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUp } from "lucide-react";

type Msg = { role: "user" | "ai"; text: string };

const SUGGESTIONS = [
  "What is VIDYA?",
  "Tell me about the projects",
  "What can you help me with?",
  "Who built you?",
];

const WELCOME =
  "Hi, I am GINI — VIDYA's AI assistant. Ask me anything.";

/**
 * GINI chat — always dark (the data-theme="dark" wrapper re-scopes the
 * CSS variables regardless of the site-level theme). Layout is a flexbox
 * column: header | messages | composer, full viewport height.
 */
export default function GiniChat() {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);

  // Auto-scroll to the latest message
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [messages, loading, error]);

  async function send(text: string) {
    const q = text.trim();
    if (!q || loading) return;
    setInput("");
    if (taRef.current) taRef.current.style.height = "auto";
    const history: Msg[] = [...messages, { role: "user", text: q }];
    setMessages(history);
    setLoading(true);
    setError(null);
    try {
      // Only our own endpoint — the key never leaves the server.
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: history.map((m) => ({
            role: m.role === "ai" ? "assistant" : "user",
            content: m.text,
          })),
        }),
      });
      const data = (await res
        .json()
        .catch(() => null)) as { reply?: string; error?: string } | null;
      if (res.ok && typeof data?.reply === "string") {
        setMessages((m) => [...m, { role: "ai", text: data.reply as string }]);
      } else if (res.status === 429) {
        setError(
          data?.error ??
            "GINI is a little busy right now. Please try again in a moment.",
        );
      } else {
        setError(
          data?.error ?? "GINI is unavailable right now. Please try again.",
        );
      }
    } catch {
      setError("GINI is unavailable right now. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  // Auto-grow textarea up to 120px, then scroll inside
  function autoGrow() {
    const ta = taRef.current;
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = `${Math.min(ta.scrollHeight, 120)}px`;
  }

  return (
    <div
      data-theme="dark"
      className="h-safe-screen flex flex-col bg-bg text-charcoal"
    >
      {/* Header */}
      <header className="flex items-center gap-3 border-b border-brdr py-4 pl-16 pr-5 md:pl-8">
        <div>
          <div className="text-lg font-bold tracking-[0.2em] text-sage">
            GINI
          </div>
          <div className="text-xs text-text-s">
            VIDYA Intelligence Interface
          </div>
        </div>
        <span
          aria-label="Online"
          className="ml-auto h-2.5 w-2.5 rounded-full bg-[#7CB98A]"
        />
      </header>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-6 md:px-8">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
          <div className="msg-in max-w-[85%] rounded-2xl bg-surf2 px-4 py-3 text-[15px] leading-relaxed text-charcoal">
            {WELCOME}
          </div>

          {messages.length === 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => send(s)}
                  className="rounded-full border border-brdr px-3.5 py-2 text-[13px] text-charcoal transition-colors duration-150 hover:bg-surf2"
                >
                  {s}
                </button>
              ))}
            </div>
          )}

          {messages.map((m, i) =>
            m.role === "user" ? (
              <div
                key={i}
                className="msg-in ml-auto max-w-[85%] rounded-2xl bg-sage px-4 py-3 text-[15px] leading-relaxed text-white"
              >
                {m.text}
              </div>
            ) : (
              <div
                key={i}
                className="msg-in max-w-[85%] rounded-2xl bg-surf2 px-4 py-3 text-[15px] leading-relaxed text-charcoal"
              >
                {m.text}
              </div>
            )
          )}

          {loading && (
            <div
              role="status"
              aria-label="GINI is thinking"
              className="msg-in flex w-16 items-center justify-center gap-1.5 rounded-2xl bg-surf2 px-4 py-4"
            >
              {[0, 1, 2].map((d) => (
                <span
                  key={d}
                  className="dot h-1.5 w-1.5 rounded-full bg-sage"
                  style={{ animationDelay: `${d * 150}ms` }}
                />
              ))}
            </div>
          )}

          {error && (
            <div className="msg-in rounded-2xl border border-[#5A3333] bg-[#33221F] px-4 py-3 text-[15px] text-[#E8A9A9]">
              {error}
            </div>
          )}
        </div>
      </div>

      {/* Composer */}
      <div className="border-t border-brdr px-4 py-3 pb-[calc(12px+env(safe-area-inset-bottom))] md:px-8">
        <div className="mx-auto flex w-full max-w-3xl items-end gap-2 rounded-3xl border border-brdr bg-surf2 px-4 py-2 transition-all duration-150 focus-within:border-sage focus-within:shadow-[0_0_0_3px_rgba(139,158,125,0.25)]">
          <textarea
            ref={taRef}
            rows={1}
            value={input}
            placeholder="Ask GINI anything…"
            aria-label="Ask GINI anything"
            onChange={(e) => {
              setInput(e.target.value);
              autoGrow();
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send(input);
              }
            }}
            className="max-h-[120px] flex-1 resize-none bg-transparent py-2 text-[15px] leading-relaxed text-charcoal outline-none placeholder:text-text-s"
          />
          <button
            onClick={() => send(input)}
            disabled={!input.trim() || loading}
            aria-label="Send message"
            className="mb-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-full bg-sage text-white transition-all duration-150 hover:bg-sage-dk active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ArrowUp size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
