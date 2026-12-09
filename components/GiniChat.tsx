"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowUp,
  BookOpen,
  Brain,
  Loader2,
  RefreshCw,
  RotateCcw,
  Square,
  Trash2,
  Wifi,
  WifiOff,
} from "lucide-react";
import {
  GINI_STARTER_PROMPTS,
  HEALTH_RETRY_DELAYS_MS,
  HEALTH_TIMEOUT_MS,
  REQUEST_TIMEOUT_MS,
  resolveOfflineFallback,
  sanitizeGiniText,
} from "@/lib/gini/offline-fallback";

type MemoryFact = { category: string; topic: string; value: string };
type Msg = {
  role: "user" | "ai";
  text: string;
  source?: string;
  model?: string | null;
  offlineAnswer?: boolean;
};

type BackendHealth = {
  status: "healthy" | "degraded";
  backend: "gini-server" | "ollama" | "llamacpp" | "offline-fastpath";
  model: string | null;
  localDocsCount: number;
};

type ConnectionState = "connecting" | "online" | "offline" | "degraded";

const WELCOME =
  "Hi, I am GINI — VIDYA's local AI assistant. Ask me anything.";

const UID_KEY = "vidya-gini-uid-v1";
const FACTS_KEY = "vidya-gini-facts-v1";
const LOCAL_GINI_ORIGIN = "http://127.0.0.1:8000";
const LOCAL_TOKEN_KEY = "vidya-gini-local-token-v1";

function delayWithAbort(ms: number, signal: AbortSignal): Promise<boolean> {
  if (signal.aborted) return Promise.resolve(false);
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", onAbort);
      resolve(true);
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      resolve(false);
    };
    signal.addEventListener("abort", onAbort, { once: true });
  });
}

function combineSignals(parent: AbortSignal, timeoutMs: number): {
  signal: AbortSignal;
  cleanup: () => void;
  didTimeout: () => boolean;
} {
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);
  const onParentAbort = () => controller.abort();
  if (parent.aborted) controller.abort();
  else parent.addEventListener("abort", onParentAbort, { once: true });

  return {
    signal: controller.signal,
    cleanup: () => {
      clearTimeout(timer);
      parent.removeEventListener("abort", onParentAbort);
    },
    didTimeout: () => timedOut,
  };
}

async function probeLocalGiniServer(
  parentSignal: AbortSignal,
): Promise<{
  status: "healthy" | "degraded";
  model: string;
  localDocsCount: number;
} | null> {
  const { signal, cleanup } = combineSignals(parentSignal, 2_000);
  try {
    const res = await fetch(`${LOCAL_GINI_ORIGIN}/health`, {
      method: "GET",
      mode: "cors",
      signal,
    });
    if (!res.ok) return null;
    const data = (await res.json().catch(() => null)) as {
      status?: string;
      local_model?: string;
      local_docs_count?: number;
    } | null;
    if (!data || (data.status !== "healthy" && data.status !== "degraded")) {
      return null;
    }
    return {
      status: data.status,
      model: data.local_model || "anna-1",
      localDocsCount: Number(data.local_docs_count ?? 0),
    };
  } catch {
    return null;
  } finally {
    cleanup();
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
 * GINI chat — resilient local-first AI interface with explicit connection states,
 * retry backoff, offline fallback, cancellable requests, and local data deletion.
 */
export default function GiniChat() {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [failedPrompt, setFailedPrompt] = useState<string | null>(null);

  const [connState, setConnState] = useState<ConnectionState>("connecting");
  const [retryCount, setRetryCount] = useState(0);
  const [statusReason, setStatusReason] = useState<string>(
    "Checking local GINI backend…",
  );
  const [health, setHealth] = useState<BackendHealth | null>(null);
  const [localConnected, setLocalConnected] = useState(false);

  const [userId, setUserId] = useState("web_visitor");
  const [sessionId, setSessionId] = useState<string | undefined>(undefined);
  const [memoryFacts, setMemoryFacts] = useState<MemoryFact[]>([]);
  const [showMemoryDrawer, setShowMemoryDrawer] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteNotice, setDeleteNotice] = useState<string | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);
  const healthAbortRef = useRef<AbortController | null>(null);
  const requestAbortRef = useRef<AbortController | null>(null);
  const userStoppedRef = useRef(false);

  const runHealthProbe = useCallback(async () => {
    healthAbortRef.current?.abort();
    const controller = new AbortController();
    healthAbortRef.current = controller;
    const { signal } = controller;

    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      setLocalConnected(false);
      setHealth(null);
      setRetryCount(0);
      setConnState("offline");
      setStatusReason("Your browser is offline.");
      return;
    }

    setConnState("connecting");
    setRetryCount(0);
    setStatusReason("Connecting to GINI backend…");

    const maxRetries = HEALTH_RETRY_DELAYS_MS.length;
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      if (signal.aborted) return;
      setRetryCount(attempt);

      const reqCtrl = combineSignals(signal, HEALTH_TIMEOUT_MS);
      let unreachable = false;
      try {
        const res = await fetch("/api/chat", {
          cache: "no-store",
          signal: reqCtrl.signal,
        });
        if (!res.ok) {
          unreachable = true;
        } else {
          const data = (await res.json().catch(() => null)) as BackendHealth | null;
          if (!data) {
            unreachable = true;
          } else if (data.backend !== "offline-fastpath") {
            setLocalConnected(data.backend === "gini-server");
            setHealth(data);
            setConnState(data.status === "healthy" ? "online" : "degraded");
            setStatusReason(
              data.status === "healthy"
                ? "Local GINI engine is ready."
                : "GINI backend is running with limited capabilities.",
            );
            reqCtrl.cleanup();
            return;
          } else {
            // Hosted deployment without server-side LLM: check visitor's local :8000 machine once
            const direct = await probeLocalGiniServer(signal);
            reqCtrl.cleanup();
            if (signal.aborted) return;
            if (direct) {
              setLocalConnected(true);
              setHealth({
                status: direct.status,
                backend: "gini-server",
                model: direct.model,
                localDocsCount: direct.localDocsCount,
              });
              setConnState(direct.status === "healthy" ? "online" : "degraded");
              setStatusReason(
                direct.status === "healthy"
                  ? "Connected to local GINI server on your machine."
                  : "Local GINI server is degraded.",
              );
              return;
            }
            // No local backend running anywhere — settle immediately into offline mode
            setLocalConnected(false);
            setHealth(data);
            setConnState("offline");
            setStatusReason(
              "No local anna-1 backend is active on this machine or host.",
            );
            return;
          }
        }
      } catch {
        unreachable = true;
      } finally {
        reqCtrl.cleanup();
      }

      if (signal.aborted) return;
      if (unreachable && attempt < maxRetries) {
        const waitMs = HEALTH_RETRY_DELAYS_MS[attempt];
        setStatusReason(
          `Backend unreachable — retrying in ${Math.round(waitMs / 1000)}s (retry ${attempt + 1}/${maxRetries})…`,
        );
        const ok = await delayWithAbort(waitMs, signal);
        if (!ok || signal.aborted) return;
      } else if (unreachable && attempt === maxRetries) {
        setLocalConnected(false);
        setHealth(null);
        setConnState("offline");
        setStatusReason(
          "Could not reach the GINI health endpoint after three retries.",
        );
        return;
      }
    }
  }, []);

  useEffect(() => {
    setUserId(getOrCreateUserId());
    setMemoryFacts(loadFacts());
    void runHealthProbe();

    const handleOnline = () => {
      void runHealthProbe();
    };
    const handleOffline = () => {
      healthAbortRef.current?.abort();
      setLocalConnected(false);
      setConnState("offline");
      setStatusReason("Browser network connection went offline.");
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      healthAbortRef.current?.abort();
      requestAbortRef.current?.abort();
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [runHealthProbe]);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [messages, loading, error]);

  function resetChat() {
    requestAbortRef.current?.abort();
    setLoading(false);
    setMessages([]);
    setSessionId(undefined);
    setError(null);
    setFailedPrompt(null);
    setInput("");
    if (taRef.current) taRef.current.style.height = "auto";
  }

  function stopCurrentRequest() {
    if (!loading) return;
    userStoppedRef.current = true;
    requestAbortRef.current?.abort();
  }

  function handleDeleteLocalData() {
    try {
      window.localStorage.removeItem(UID_KEY);
      window.localStorage.removeItem(FACTS_KEY);
      window.sessionStorage.removeItem(LOCAL_TOKEN_KEY);
    } catch {
      // ignore storage failures
    }
    setMemoryFacts([]);
    setShowMemoryDrawer(false);
    setConfirmDelete(false);
    setSessionId(undefined);
    setMessages([]);
    setUserId(getOrCreateUserId());
    setDeleteNotice("Saved GINI memory and local session ID were deleted.");
  }

  async function send(text: string) {
    const q = text.trim();
    if (!q || loading) return;

    setError(null);
    setFailedPrompt(null);
    setDeleteNotice(null);

    if (connState === "offline") {
      setInput("");
      if (taRef.current) taRef.current.style.height = "auto";
      const fallback = resolveOfflineFallback(q);
      setMessages((prev) => [
        ...prev,
        { role: "user", text: q },
        {
          role: "ai",
          text: fallback.text,
          source: fallback.kind === "math" ? "offline-math" : "offline-answer",
          offlineAnswer: true,
        },
      ]);
      return;
    }

    const baseMessages = messages;
    const history: Msg[] = [...baseMessages, { role: "user", text: q }];
    setMessages(history);
    setInput("");
    if (taRef.current) taRef.current.style.height = "auto";
    setLoading(true);
    userStoppedRef.current = false;

    const controller = new AbortController();
    requestAbortRef.current = controller;
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, REQUEST_TIMEOUT_MS);

    try {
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
              signal: controller.signal,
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
                  text: sanitizeGiniText(localData.response as string),
                  source: localData.source ?? "gini-server",
                  model: localData.model ?? health?.model ?? "anna-1",
                },
              ]);
              return;
            }
          }
        } catch (localErr) {
          if (userStoppedRef.current || timedOut) throw localErr;
          setLocalConnected(false);
        }
      }

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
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
        const isOfflineFallback = data.source === "offline-fastpath";
        if (data.source?.includes("gini-server")) {
          setConnState("online");
          setHealth((prev) => ({
            status: "healthy",
            backend: "gini-server",
            model: data.model ?? prev?.model ?? "anna-1",
            localDocsCount: prev?.localDocsCount ?? 0,
          }));
        } else if (
          data.source?.includes("ollama") ||
          data.source?.includes("llamacpp")
        ) {
          setConnState("online");
          setHealth((prev) => ({
            status: "healthy",
            backend: data.source?.includes("llamacpp") ? "llamacpp" : "ollama",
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
            text: sanitizeGiniText(data.reply as string),
            source: data.source,
            model: data.model ?? null,
            offlineAnswer: isOfflineFallback,
          },
        ]);
      } else {
        // Restore text so the visitor never loses what they wrote and can Retry
        setMessages(baseMessages);
        setInput(q);
        setFailedPrompt(q);
        if (res.status === 429) {
          setError(
            data?.error ??
              "GINI is a little busy right now. Your prompt is kept below — press Retry in a moment.",
          );
        } else {
          setError(
            data?.error ??
              "GINI could not answer right now. Your prompt is kept below — press Retry to try again.",
          );
        }
      }
    } catch {
      setMessages(baseMessages);
      setInput(q);
      if (userStoppedRef.current) {
        setFailedPrompt(q);
        setError("Generation stopped. Your prompt was restored below.");
      } else if (timedOut) {
        setFailedPrompt(q);
        setError(
          "GINI took longer than 30 seconds to respond. Your prompt is preserved below — press Retry.",
        );
      } else {
        setFailedPrompt(q);
        setError(
          "Connection failed while sending your message. Your prompt is preserved below — press Retry.",
        );
      }
    } finally {
      clearTimeout(timer);
      requestAbortRef.current = null;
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

  const isOffline = connState === "offline";

  const statusMeta = {
    connecting: {
      label:
        retryCount > 0 ? `Connecting (retry ${retryCount}/3)…` : "Connecting…",
      cls: "border-brdr text-text-s",
      icon: <Loader2 size={12} className="animate-spin text-saffron" aria-hidden />,
    },
    online: {
      label: `Online · ${health?.model || "anna-1"}`,
      cls: "border-sage/50 text-charcoal",
      icon: <Wifi size={12} className="text-sage" aria-hidden />,
    },
    degraded: {
      label: "Degraded",
      cls: "border-saffron/50 text-saffron",
      icon: <AlertTriangle size={12} className="text-saffron" aria-hidden />,
    },
    offline: {
      label: "Offline",
      cls: "border-saffron/50 text-saffron",
      icon: <WifiOff size={12} className="text-saffron" aria-hidden />,
    },
  }[connState];

  return (
    <div
      data-theme="dark"
      className="h-safe-screen flex flex-col bg-bg text-charcoal"
    >
      {/* Header */}
      <header className="flex flex-wrap items-center gap-3 border-b border-brdr py-3.5 pl-16 pr-5 md:pl-20">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <h1 className="font-mono text-base font-bold tracking-[0.18em] text-charcoal">
              GINI
            </h1>
            <span className="rounded-full border border-brdr bg-surf2 px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] text-sage">
              Local
            </span>
          </div>
          <div className="truncate font-mono text-[11px] text-text-s">
            Local Intelligence
          </div>
        </div>

        <div className="ml-auto flex items-center gap-2">
          {messages.length > 0 && (
            <button
              type="button"
              onClick={resetChat}
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-brdr px-3 font-mono text-[11px] text-text-s transition-colors hover:border-text-s hover:text-charcoal"
              title="Start a new chat"
            >
              <RotateCcw size={12} aria-hidden />
              <span className="hidden sm:inline">New chat</span>
            </button>
          )}
          <div
            role="status"
            aria-live="polite"
            className={`inline-flex items-center gap-1.5 rounded-full border bg-surf2 px-3 py-1 font-mono text-[11px] ${statusMeta.cls}`}
          >
            {statusMeta.icon}
            <span className="max-w-[180px] truncate">{statusMeta.label}</span>
          </div>
        </div>
      </header>

      {/* Memory, Document status & local data deletion strip */}
      <div className="border-b border-brdr bg-cream px-4 py-2 pl-16 md:px-8 md:pl-20">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isOffline}
              aria-expanded={!isOffline && showMemoryDrawer}
              onClick={() => setShowMemoryDrawer((v) => !v)}
              title={
                isOffline
                  ? "Memory sync requires an active local GINI connection"
                  : "View saved local memory facts"
              }
              className="inline-flex h-7 items-center gap-1.5 rounded-full border border-brdr bg-surf2 px-2.5 font-mono text-charcoal transition-colors hover:border-text-s disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Brain size={12} aria-hidden />
              <span>Memory ({memoryFacts.length})</span>
            </button>

            <button
              type="button"
              disabled={isOffline}
              title={
                isOffline
                  ? "Document search requires an active local GINI connection"
                  : "Local document store status"
              }
              onClick={() =>
                setInput("Search my local documents for ")
              }
              className="inline-flex h-7 items-center gap-1.5 rounded-full border border-brdr bg-surf2 px-2.5 font-mono text-charcoal transition-colors hover:border-text-s disabled:cursor-not-allowed disabled:opacity-45"
            >
              <BookOpen size={12} aria-hidden />
              <span>Docs ({health?.localDocsCount ?? 0})</span>
            </button>

            {isOffline && (
              <span className="font-mono text-[10px] text-text-s">
                Memory &amp; document search disabled while offline.
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex h-7 items-center gap-1.5 rounded-full border border-brdr px-2.5 font-mono text-text-s transition-colors hover:border-saffron hover:text-charcoal"
              >
                <Trash2 size={11} aria-hidden />
                <span>Delete my data</span>
              </button>
            ) : (
              <div className="flex items-center gap-1.5 rounded-full border border-saffron/60 bg-surf2 px-2.5 py-0.5">
                <span className="font-mono text-[10px] text-charcoal">
                  Clear memory &amp; local ID?
                </span>
                <button
                  type="button"
                  onClick={handleDeleteLocalData}
                  className="rounded-full bg-[#A05252] px-2 py-0.5 font-mono text-[10px] font-semibold text-white hover:opacity-90"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="rounded-full px-1.5 py-0.5 font-mono text-[10px] text-text-s hover:text-charcoal"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>

        {showMemoryDrawer && !isOffline && (
          <div className="mx-auto mt-2 max-w-3xl rounded-lg border border-brdr bg-bg p-3 text-xs text-text-s">
            {memoryFacts.length === 0 ? (
              <p>
                No local facts saved yet. Say{" "}
                <code className="text-charcoal">remember my name is ...</code>{" "}
                in chat to store facts on this device.
              </p>
            ) : (
              <ul className="space-y-1">
                {memoryFacts.map((f, idx) => (
                  <li key={`${f.category}-${f.topic}-${idx}`}>
                    <span className="font-mono text-[10px] uppercase text-sage">
                      {f.category}
                    </span>{" "}
                    · {f.topic}: <span className="text-charcoal">{f.value}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {deleteNotice && (
          <p className="mx-auto mt-1.5 max-w-3xl font-mono text-[11px] text-sage">
            {deleteNotice}
          </p>
        )}
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-6 md:px-8">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
          {(connState === "offline" || connState === "degraded") && (
            <div
              role="region"
              aria-label="GINI connection status notice"
              className="rounded-xl border border-saffron/45 bg-surf2 p-4 text-[13px] leading-relaxed text-charcoal"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-charcoal">
                    {connState === "offline"
                      ? "GINI’s full local AI assistant is offline"
                      : "GINI is running in degraded mode"}
                  </p>
                  <p className="mt-1 text-text-s">{statusReason}</p>
                  <p className="mt-2 text-text-s">
                    <span className="font-medium text-charcoal">
                      What still works:
                    </span>{" "}
                    Exact offline arithmetic and the four starter overview
                    questions run directly in your browser.
                  </p>
                  <div className="mt-2.5 rounded-lg border border-brdr bg-bg px-3 py-2 text-[12px] text-text-s">
                    <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-charcoal">
                      Running GINI locally on your machine
                    </p>
                    <ol className="mt-1 list-decimal space-y-0.5 pl-4">
                      <li>
                        Start the local VIDYA GINI backend with{" "}
                        <code className="text-charcoal">anna-1</code> on{" "}
                        <code className="text-charcoal">
                          http://127.0.0.1:8000
                        </code>
                        .
                      </li>
                      <li>
                        Keep this browser tab open on the same machine, then
                        press <strong className="text-charcoal">Retry</strong>.
                      </li>
                    </ol>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void runHealthProbe()}
                  className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-brdr bg-bg px-3.5 font-mono text-[11px] font-medium text-charcoal transition-colors hover:border-saffron hover:bg-cream"
                >
                  <RefreshCw size={12} aria-hidden />
                  <span>Retry</span>
                </button>
              </div>
            </div>
          )}

          <div className="msg-in max-w-[85%] rounded-2xl bg-surf2 px-4 py-3 text-[15px] leading-relaxed text-charcoal">
            {WELCOME}
          </div>

          {messages.length === 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
              {GINI_STARTER_PROMPTS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => void send(s)}
                  className="rounded-full border border-brdr px-3.5 py-2 text-left text-[13px] text-charcoal transition-colors duration-150 hover:bg-surf2"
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
                {m.offlineAnswer && (
                  <span className="mb-2 inline-block rounded-full border border-saffron/50 bg-bg px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-saffron">
                    Offline answer
                  </span>
                )}
                <div className="whitespace-pre-wrap">{m.text}</div>
                {(m.model || m.source) && !m.offlineAnswer && (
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
              aria-label="GINI is typing"
              className="msg-in flex items-center gap-2 self-start rounded-2xl bg-surf2 px-4 py-3.5"
            >
              {[0, 1, 2].map((d) => (
                <span
                  key={d}
                  className="dot h-1.5 w-1.5 rounded-full bg-sage"
                  style={{ animationDelay: `${d * 150}ms` }}
                />
              ))}
              <span className="ml-1 font-mono text-[11px] text-text-s">
                Thinking…
              </span>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="msg-in flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#5A3333] bg-[#33221F] px-4 py-3 text-[14px] text-[#E8A9A9]"
            >
              <span>{error}</span>
              {failedPrompt && (
                <button
                  type="button"
                  onClick={() => void send(failedPrompt)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#E8A9A9]/40 bg-black/20 px-3 font-mono text-[11px] font-medium text-[#FCECEC] hover:bg-black/35"
                >
                  <RefreshCw size={12} aria-hidden />
                  <span>Retry</span>
                </button>
              )}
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
            placeholder={
              isOffline
                ? "Ask a starter question or type arithmetic (Offline mode)…"
                : "Ask GINI anything…"
            }
            aria-label="Ask GINI anything"
            onChange={(e) => {
              setInput(e.target.value);
              autoGrow();
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void send(input);
              }
            }}
            className="max-h-[120px] min-w-0 flex-1 resize-none overflow-hidden bg-transparent py-2 text-[15px] leading-relaxed text-charcoal outline-none placeholder:text-text-s"
          />
          {loading ? (
            <button
              type="button"
              onClick={stopCurrentRequest}
              aria-label="Stop response"
              title="Stop response"
              className="mb-0.5 inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border border-[#5A3333] bg-[#33221F] px-3.5 font-mono text-[11px] font-semibold text-[#FCECEC] transition-colors hover:bg-[#492D29]"
            >
              <Square size={12} fill="currentColor" aria-hidden />
              <span>Stop</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void send(input)}
              disabled={!input.trim()}
              aria-label="Send message"
              className="mb-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-full bg-sage text-white transition-all duration-150 hover:bg-sage-dk active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ArrowUp size={18} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
