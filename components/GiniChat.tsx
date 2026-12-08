"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUp, RotateCcw } from "lucide-react";

type MemoryFact = { category: string; topic: string; value: string };
type Msg = {
  role: "user" | "ai";
  text: string;
  source?: string;
  model?: string | null;
};

type BackendHealth = {
  status: "healthy" | "degraded";
  backend: "gini-server" | "ollama" | "llamacpp" | "offline-fastpath";
  model: string | null;
  localDocsCount: number;
};

const SUGGESTIONS = [
  "What is VIDYA?",
  "Tell me about TYPE.IN and the projects",
  "Calculate (128 * 45) / 12 + 37",
  "What can you do?",
];

const WELCOME =
  "Hi, I am GINI — VIDYA's local AI assistant. Ask me anything.";

const UID_KEY = "vidya-gini-uid-v1";
const FACTS_KEY = "vidya-gini-facts-v1";
const LOCAL_GINI_ORIGIN = "http://127.0.0.1:8000";
const LOCAL_TOKEN_KEY = "vidya-gini-local-token-v1";

async function probeLocalGiniServer(): Promise<{
  model: string;
  localDocsCount: number;
} | null> {
  try {
    const res = await fetch(`${LOCAL_GINI_ORIGIN}/health`, {
      method: "GET",
      mode: "cors",
      signal: AbortSignal.timeout(1500),
    });
    if (!res.ok) return null;
    const data = (await res.json().catch(() => null)) as {
      status?: string;
      local_model?: string;
      local_docs_count?: number;
    } | null;
    if (!data || data.status !== "healthy") return null;
    return {
      model: data.local_model || "anna-1",
      localDocsCount: Number(data.local_docs_count ?? 0),
    };
  } catch {
    return null;
  }
}

async function getLocalBearerToken(): Promise<string | null> {
  try {
    const cached = window.sessionStorage.getItem(LOCAL_TOKEN_KEY);
    if (cached) return cached;
  } catch {
    // ignore storage failures
  }
  try {
    const res = await fetch(`${LOCAL_GINI_ORIGIN}/auth/guest`, {
      method: "POST",
      mode: "cors",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "VIDYA Web Visitor" }),
      signal: AbortSignal.timeout(2500),
    });
    if (!res.ok) return null;
    const data = (await res.json().catch(() => null)) as {
      token?: string;
    } | null;
    if (data?.token) {
      try {
        window.sessionStorage.setItem(LOCAL_TOKEN_KEY, data.token);
      } catch {
        // ignore storage failures
      }
      return data.token;
    }
    return null;
  } catch {
    return null;
  }
}

function getOrCreateUserId(): string {
  try {
    const existing = window.localStorage.getItem(UID_KEY);
    if (existing) return existing;
    const id =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? `web_${crypto.randomUUID().replace(/-/g, "").slice(0, 12)}`
        : `web_${Date.now().toString(36)}`;
    window.localStorage.setItem(UID_KEY, id);
    return id;
  } catch {
    return "web_visitor";
  }
}

function loadFacts(): MemoryFact[] {
  try {
    const raw = window.localStorage.getItem(FACTS_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed) ? (parsed as MemoryFact[]) : [];
  } catch {
    return [];
  }
}

function saveFacts(facts: MemoryFact[]) {
  try {
    window.localStorage.setItem(FACTS_KEY, JSON.stringify(facts.slice(0, 30)));
  } catch {
    // ignore storage quota errors
  }
}

/**
 * GINI chat — always dark (the data-theme="dark" wrapper re-scopes the
 * CSS variables regardless of the site-level theme). Backed by the local
 * GINI backend (d:\vidya\gini\server / Ollama anna-1 / fast_tools).
 */
export default function GiniChat() {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [health, setHealth] = useState<BackendHealth | null>(null);
  const [localConnected, setLocalConnected] = useState(false);
  const [userId, setUserId] = useState("web_visitor");
  const [sessionId, setSessionId] = useState<string | undefined>(undefined);
  const [memoryFacts, setMemoryFacts] = useState<MemoryFact[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    setUserId(getOrCreateUserId());
    setMemoryFacts(loadFacts());
    let active = true;
    void (async () => {
      try {
        const res = await fetch("/api/chat", { cache: "no-store" });
        const data = res.ok ? ((await res.json()) as BackendHealth) : null;
        if (active && data) setHealth(data);
        if (!data || data.backend === "offline-fastpath") {
          const direct = await probeLocalGiniServer();
          if (active && direct) {
            setLocalConnected(true);
            setHealth({
              status: "healthy",
              backend: "gini-server",
              model: direct.model,
              localDocsCount: direct.localDocsCount,
            });
          }
        }
      } catch {
        const direct = await probeLocalGiniServer();
        if (active && direct) {
          setLocalConnected(true);
          setHealth({
            status: "healthy",
            backend: "gini-server",
            model: direct.model,
            localDocsCount: direct.localDocsCount,
          });
        }
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [messages, loading, error]);

  function resetChat() {
    setMessages([]);
    setSessionId(undefined);
    setError(null);
    setInput("");
    if (taRef.current) taRef.current.style.height = "auto";
  }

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
      // Try visitor's running d:\vidya\gini local server (:8000) directly if connected
      if (localConnected) {
        try {
          let token = await getLocalBearerToken();
          const callLocal = async (tok: string | null) => {
            const headers: Record<string, string> = {
              "Content-Type": "application/json",
            };
            if (tok) headers.Authorization = `Bearer ${tok}`;
            return fetch(`${LOCAL_GINI_ORIGIN}/chat`, {
              method: "POST",
              mode: "cors",
              headers,
              body: JSON.stringify({
                message: q,
                messages: history.map((m) => ({
                  role: m.role === "ai" ? "assistant" : "user",
                  content: m.text,
                })),
                user_id: userId,
                session_id: sessionId,
              }),
              signal: AbortSignal.timeout(90_000),
            });
          };
          let localRes = await callLocal(token);
          if (localRes.status === 401) {
            try {
              window.sessionStorage.removeItem(LOCAL_TOKEN_KEY);
            } catch {
              // ignore
            }
            token = await getLocalBearerToken();
            localRes = await callLocal(token);
          }
          if (localRes.ok) {
            const localData = (await localRes.json().catch(() => null)) as {
              response?: string;
              source?: string;
              model?: string | null;
              session_id?: string;
            } | null;
            if (typeof localData?.response === "string") {
              if (localData.session_id) setSessionId(localData.session_id);
              setMessages((m) => [
                ...m,
                {
                  role: "ai",
                  text: localData.response as string,
                  source: localData.source ?? "gini-server",
                  model: localData.model ?? health?.model ?? "anna-1",
                },
              ]);
              setLoading(false);
              return;
            }
          }
        } catch {
          setLocalConnected(false);
        }
      }

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId,
          sessionId,
          memoryFacts,
          messages: history.map((m) => ({
            role: m.role === "ai" ? "assistant" : "user",
            content: m.text,
          })),
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        reply?: string;
        source?: string;
        model?: string | null;
        sessionId?: string;
        newFact?: MemoryFact;
        error?: string;
      } | null;

      if (res.ok && typeof data?.reply === "string") {
        if (data.sessionId) setSessionId(data.sessionId);
        if (data.source?.includes("gini-server")) {
          setHealth((prev) => ({
            status: "healthy",
            backend: "gini-server",
            model: data.model ?? prev?.model ?? "anna-1",
            localDocsCount: prev?.localDocsCount ?? 0,
          }));
        } else if (data.source?.includes("ollama")) {
          setHealth((prev) => ({
            status: "healthy",
            backend: "ollama",
            model: data.model ?? prev?.model ?? "anna-1",
            localDocsCount: prev?.localDocsCount ?? 0,
          }));
        }
        if (data.newFact) {
          setMemoryFacts((prev) => {
            const filtered = prev.filter(
              (f) =>
                !(
                  f.category === data.newFact!.category &&
                  f.topic === data.newFact!.topic
                ),
            );
            const next = [data.newFact!, ...filtered];
            saveFacts(next);
            return next;
          });
        }
        setMessages((m) => [
          ...m,
          {
            role: "ai",
            text: data.reply as string,
            source: data.source,
            model: data.model ?? null,
          },
        ]);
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

  function autoGrow() {
    const ta = taRef.current;
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = `${Math.min(ta.scrollHeight, 120)}px`;
    ta.style.overflowY = ta.scrollHeight > 120 ? "auto" : "hidden";
  }

  const statusLabel = health
    ? health.backend === "gini-server"
      ? `Local GINI Server · ${health.model || "anna-1"}`
      : health.backend === "ollama"
        ? `Local GINI Engine · ${health.model || "anna-1"}`
        : health.backend === "llamacpp"
          ? `Local Engine · ${health.model || "local"}`
          : "VIDYA Built-In · Offline"
    : "Connecting…";

  return (
    <div
      data-theme="dark"
      className="h-safe-screen flex flex-col bg-bg text-charcoal"
    >
      {/* Header */}
      <header className="flex items-center gap-3 border-b border-brdr py-4 pl-16 pr-5 md:pl-20">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <span className="font-mono text-base font-bold tracking-[0.18em] text-charcoal">
              GINI
            </span>
            <span className="rounded-full border border-brdr bg-surf2 px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] text-sage">
              Local
            </span>
          </div>
          <div className="truncate font-mono text-[11px] text-text-s">
            Local Intelligence
          </div>
        </div>

        <div className="ml-auto flex items-center gap-2.5">
          {messages.length > 0 && (
            <button
              type="button"
              onClick={resetChat}
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-brdr px-3 font-mono text-[11px] text-text-s transition-colors hover:border-text-s hover:text-charcoal"
              title="Start a new chat"
            >
              <RotateCcw size={12} />
              <span className="hidden sm:inline">New chat</span>
            </button>
          )}
          <div className="inline-flex items-center gap-2 rounded-full border border-brdr bg-surf2 px-3 py-1 font-mono text-[10px] text-text-s">
            <span
              aria-hidden
              className={`h-1.5 w-1.5 rounded-full ${
                health?.status === "healthy" ? "bg-sage" : "bg-saffron"
              }`}
            />
            <span className="max-w-[160px] truncate">{statusLabel}</span>
          </div>
        </div>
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
                className="msg-in ml-auto max-w-[85%] whitespace-pre-wrap rounded-2xl bg-sage px-4 py-3 text-[15px] leading-relaxed text-white"
              >
                {m.text}
              </div>
            ) : (
              <div
                key={i}
                className="msg-in max-w-[85%] rounded-2xl bg-surf2 px-4 py-3 text-[15px] leading-relaxed text-charcoal"
              >
                <div className="whitespace-pre-wrap">{m.text}</div>
                {(m.model || m.source) && (
                  <p className="mt-2 text-[10px] uppercase tracking-[0.12em] text-text-s">
                    {(() => {
                      const cleanSource = m.source
                        ?.replace(/ollama/gi, "local-ai")
                        .replace(/llamacpp/gi, "local-ai");
                      return m.model
                        ? `${m.model}${cleanSource ? ` · ${cleanSource}` : ""}`
                        : cleanSource;
                    })()}
                  </p>
                )}
              </div>
            ),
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
            className="max-h-[120px] min-w-0 flex-1 resize-none overflow-hidden bg-transparent py-2 text-[15px] leading-relaxed text-charcoal outline-none placeholder:text-text-s"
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
