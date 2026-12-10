"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  BookOpen,
  Brain,
  Check,
  ClipboardCopy,
  Loader2,
  Pencil,
  RefreshCw,
  RotateCcw,
  Square,
  Trash2,
  Upload,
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
import { validateDocumentContent } from "@/lib/gini/safe-markdown";
import {
  readVersionedStorage,
  safeJsonParse,
  safeLocalGet,
  safeLocalRemove,
  writeVersionedStorage,
} from "@/lib/storage";
import StatusBadge from "@/components/StatusBadge";
import GiniMarkdown from "@/components/GiniMarkdown";
import { Dialog } from "@/components/ui/Dialog";
import { ProgressBar } from "@/components/ui/Feedback";
import { COPY } from "@/data/copy";
import { trackEvent } from "@/lib/observability/analytics";

type MemoryFact = { category: string; topic: string; value: string };
type LocalDoc = { id: string; name: string; bytes: number; text: string };
type Msg = {
  id: string;
  role: "user" | "ai";
  text: string;
  timestamp: string;
  source?: string;
  model?: string | null;
  offlineAnswer?: boolean;
  engineLabel?: string;
};

type BackendHealth = {
  status: "healthy" | "degraded";
  backend: "gini-server" | "ollama" | "llamacpp" | "offline-fastpath";
  model: string | null;
  localDocsCount: number;
};

type ConnectionState = "connecting" | "online" | "offline" | "degraded";

type PersistedGiniState = {
  userId: string;
  facts: MemoryFact[];
};

const MAX_INPUT_CHARS = 2000;
const MAX_LOCAL_DOCS = 5;
const MAX_DOC_BYTES = 256 * 1024;
const GINI_STORAGE_KEY = "vidya-gini-state-v2";
const GINI_STORAGE_VERSION = 2;
const LEGACY_UID_KEY = "vidya-gini-uid-v1";
const LEGACY_FACTS_KEY = "vidya-gini-facts-v1";
const LOCAL_GINI_ORIGIN = "http://127.0.0.1:8000";
const LOCAL_TOKEN_KEY = "vidya-gini-local-token-v1";

function nowStamp(): string {
  return new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function makeUid(): string {
  return typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? `web_${crypto.randomUUID().replace(/-/g, "").slice(0, 12)}`
    : `web_${Date.now().toString(36)}`;
}

function loadGiniState(): PersistedGiniState {
  return readVersionedStorage<PersistedGiniState>({
    key: GINI_STORAGE_KEY,
    currentVersion: GINI_STORAGE_VERSION,
    fallback: { userId: makeUid(), facts: [] },
    legacyKeys: [
      () => {
        const legacyUid = safeLocalGet(LEGACY_UID_KEY);
        const legacyFacts = safeJsonParse<unknown>(safeLocalGet(LEGACY_FACTS_KEY));
        if (!legacyUid && !Array.isArray(legacyFacts)) return null;
        return {
          userId: legacyUid || makeUid(),
          facts: Array.isArray(legacyFacts) ? (legacyFacts as MemoryFact[]) : [],
        };
      },
    ],
  });
}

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
    const data = (await res.json().catch(() => null)) as { token?: string } | null;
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

/**
 * GINI chat (Stage 2 · C2) — full-height chat with connection state machine,
 * sanitized markdown + code copy, offline fallback, editable memory & session docs,
 * completed-reply live announcements, Jump to latest, and safe versioned persistence.
 */
export default function GiniChat() {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [failedPrompt, setFailedPrompt] = useState<string | null>(null);
  const [storageWarning, setStorageWarning] = useState<string | null>(null);
  const [replyAnnouncement, setReplyAnnouncement] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [connState, setConnState] = useState<ConnectionState>("connecting");
  const [retryCount, setRetryCount] = useState(0);
  const [statusReason, setStatusReason] = useState("Checking local GINI backend…");
  const [health, setHealth] = useState<BackendHealth | null>(null);
  const [localConnected, setLocalConnected] = useState(false);

  const [userId, setUserId] = useState("web_visitor");
  const [sessionId, setSessionId] = useState<string | undefined>(undefined);
  const [memoryFacts, setMemoryFacts] = useState<MemoryFact[]>([]);
  const [memoryModalOpen, setMemoryModalOpen] = useState(false);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editingValue, setEditingValue] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteNotice, setDeleteNotice] = useState<string | null>(null);

  const [docsModalOpen, setDocsModalOpen] = useState(false);
  const [localDocs, setLocalDocs] = useState<LocalDoc[]>([]);
  const [docProgress, setDocProgress] = useState<number | null>(null);
  const [docError, setDocError] = useState<string | null>(null);

  const [showJumpBottom, setShowJumpBottom] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);
  const healthAbortRef = useRef<AbortController | null>(null);
  const requestAbortRef = useRef<AbortController | null>(null);
  const userStoppedRef = useRef(false);

  const persistMemory = useCallback(
    (uid: string, nextFacts: MemoryFact[]) => {
      const res = writeVersionedStorage(GINI_STORAGE_KEY, GINI_STORAGE_VERSION, {
        userId: uid,
        facts: nextFacts.slice(0, 30),
      });
      if (!res.ok) {
        setStorageWarning(
          res.reason === "quota"
            ? "Browser storage quota full — latest memory changes are kept for this session only."
            : "Browser storage is unavailable — memory changes apply to this session only.",
        );
      } else {
        setStorageWarning(null);
      }
    },
    [],
  );

  const runHealthProbe = useCallback(async (checkLocalMachine = false) => {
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
            const direct = checkLocalMachine
              ? await probeLocalGiniServer(signal)
              : null;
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
            setLocalConnected(false);
            setHealth(data);
            setConnState("offline");
            setStatusReason("No local anna-1 backend is active on this machine or host.");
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
    const restored = loadGiniState();
    setUserId(restored.userId);
    setMemoryFacts(restored.facts);
    persistMemory(restored.userId, restored.facts);
    void runHealthProbe();

    const handleOnline = () => void runHealthProbe();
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
  }, [persistMemory, runHealthProbe]);

  function scrollToLatest(smooth = true) {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: smooth ? "smooth" : "auto" });
  }

  useEffect(() => {
    scrollToLatest(true);
  }, [messages.length, loading, error]);

  function onMessagesScroll() {
    const el = scrollRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    setShowJumpBottom(distanceFromBottom > 140);
  }

  function newChat() {
    requestAbortRef.current?.abort();
    setLoading(false);
    setMessages([]);
    setSessionId(undefined);
    setError(null);
    setFailedPrompt(null);
    setInput("");
    if (taRef.current) taRef.current.style.height = "auto";
  }

  function clearChatHistory() {
    newChat();
    setReplyAnnouncement("Chat messages cleared.");
  }

  function stopCurrentRequest() {
    if (!loading) return;
    userStoppedRef.current = true;
    requestAbortRef.current?.abort();
  }

  function handleDeleteLocalData() {
    safeLocalRemove(GINI_STORAGE_KEY);
    safeLocalRemove(LEGACY_UID_KEY);
    safeLocalRemove(LEGACY_FACTS_KEY);
    try {
      window.sessionStorage.removeItem(LOCAL_TOKEN_KEY);
    } catch {
      // ignore storage failures
    }
    const freshUid = makeUid();
    setUserId(freshUid);
    setMemoryFacts([]);
    setLocalDocs([]);
    setConfirmDelete(false);
    setMemoryModalOpen(false);
    setSessionId(undefined);
    setMessages([]);
    setDeleteNotice("Saved GINI memory and local session ID were deleted.");
  }

  async function handleDocUpload(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    setDocError(null);
    if (localDocs.length >= MAX_LOCAL_DOCS) {
      setDocError(`You can attach up to ${MAX_LOCAL_DOCS} local session documents.`);
      return;
    }
    const file = fileList[0];
    setDocProgress(25);
    try {
      const buf = new Uint8Array(await file.arrayBuffer());
      setDocProgress(65);
      const checked = validateDocumentContent(buf, MAX_DOC_BYTES);
      if (!checked.ok) {
        setDocError(checked.error);
        setDocProgress(null);
        return;
      }
      const safeName = file.name.replace(/[^\w.\- ]+/g, "_").slice(0, 64) || "document.txt";
      setLocalDocs((prev) => [
        ...prev,
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: safeName,
          bytes: buf.byteLength,
          text: checked.text,
        },
      ]);
      setDocProgress(100);
      window.setTimeout(() => setDocProgress(null), 400);
    } catch {
      setDocError("Could not read that file.");
      setDocProgress(null);
    }
  }

  async function copyMessage(id: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      // clipboard unavailable
    }
  }

  async function send(text: string, opts?: { replaceFromIndex?: number }) {
    const q = text.slice(0, MAX_INPUT_CHARS).trim();
    if (!q || loading) return;

    setError(null);
    setFailedPrompt(null);
    setDeleteNotice(null);

    const baseMessages =
      opts?.replaceFromIndex !== undefined
        ? messages.slice(0, opts.replaceFromIndex)
        : messages;

    if (connState === "offline") {
      setInput("");
      if (taRef.current) taRef.current.style.height = "auto";
      const fallback = resolveOfflineFallback(q);
      const aiMsg: Msg = {
        id: `ai-${Date.now()}`,
        role: "ai",
        text: fallback.text,
        timestamp: nowStamp(),
        source: fallback.kind === "math" ? "offline-math" : "offline-answer",
        offlineAnswer: true,
        engineLabel: fallback.kind === "math" ? "Exact offline RPN" : "Offline fallback",
      };
      setMessages([
        ...baseMessages,
        { id: `u-${Date.now()}`, role: "user", text: q, timestamp: nowStamp() },
        aiMsg,
      ]);
      setReplyAnnouncement("GINI provided an offline answer.");
      return;
    }

    const userMsg: Msg = {
      id: `u-${Date.now()}`,
      role: "user",
      text: q,
      timestamp: nowStamp(),
    };
    const history: Msg[] = [...baseMessages, userMsg];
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
      const docsContextPrefix =
        localDocs.length > 0
          ? `[Attached session docs: ${localDocs
              .map((d) => `${d.name}: ${d.text.slice(0, 600)}`)
              .join(" | ")}]\n\n`
          : "";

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
                message: `${docsContextPrefix}${q}`,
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
              const cleaned = sanitizeGiniText(localData.response);
              setMessages((m) => [
                ...m,
                {
                  id: `ai-${Date.now()}`,
                  role: "ai",
                  text: cleaned,
                  timestamp: nowStamp(),
                  source: localData.source ?? "gini-server",
                  model: localData.model ?? health?.model ?? "anna-1",
                  engineLabel: localData.model ?? health?.model ?? "anna-1",
                },
              ]);
              setReplyAnnouncement("GINI finished replying.");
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
          messages: history.map((m, idx) => ({
            role: m.role === "ai" ? "assistant" : "user",
            content:
              idx === history.length - 1 ? `${docsContextPrefix}${m.text}` : m.text,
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
            persistMemory(userId, next);
            return next;
          });
        }
        const cleanedReply = sanitizeGiniText(data.reply);
        setMessages((m) => [
          ...m,
          {
            id: `ai-${Date.now()}`,
            role: "ai",
            text: cleanedReply,
            timestamp: nowStamp(),
            source: data.source,
            model: data.model ?? null,
            offlineAnswer: isOfflineFallback,
            engineLabel:
              data.source === "math"
                ? "Exact offline RPN"
                : data.model || "GINI",
          },
        ]);
        setReplyAnnouncement("GINI finished replying.");
      } else {
        setMessages(baseMessages);
        setInput(q);
        setFailedPrompt(q);
        trackEvent("error_shown", "/gini", "gini");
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
        trackEvent("error_shown", "/gini", "gini");
        setError(
          "GINI took longer than 30 seconds to respond. Your prompt is preserved below — press Retry.",
        );
      } else {
        setFailedPrompt(q);
        trackEvent("error_shown", "/gini", "gini");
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
      {/* Accessible completed-reply announcer (never announces per-token) */}
      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {replyAnnouncement}
      </div>

      {/* Header */}
      <header className="flex flex-wrap items-center gap-3 border-b border-brdr py-3.5 pl-16 pr-5 md:pl-20">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <h1 className="font-mono text-base font-bold tracking-[0.18em] text-charcoal">
              GINI
            </h1>
            <StatusBadge kind="local" />
          </div>
          <div className="truncate font-mono text-[11px] text-text-s">
            Local Intelligence
          </div>
        </div>

        <div className="ml-auto flex flex-wrap items-center gap-2">
          {messages.length > 0 && (
            <>
              <button
                type="button"
                onClick={newChat}
                className="inline-flex h-8 items-center gap-1.5 rounded-full border border-brdr px-3 font-mono text-[11px] text-text-s transition-colors hover:border-text-s hover:text-charcoal"
                title="Start a new chat thread"
              >
                <RotateCcw size={12} aria-hidden />
                <span className="hidden sm:inline">New chat</span>
              </button>
              <button
                type="button"
                onClick={clearChatHistory}
                className="inline-flex h-8 items-center gap-1 rounded-full border border-brdr px-3 font-mono text-[11px] text-text-s transition-colors hover:border-text-s hover:text-charcoal"
                title="Clear visible chat history"
              >
                <span>Clear chat</span>
              </button>
            </>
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

      {/* Memory, Documents & Local Data Strip */}
      <div className="border-b border-brdr bg-cream px-4 py-2 pl-16 md:px-8 md:pl-20">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isOffline}
              onClick={() => setMemoryModalOpen(true)}
              title={
                isOffline
                  ? "Memory sync disabled while offline — requires active GINI backend"
                  : "View, edit, or delete saved memory facts"
              }
              className="inline-flex h-7 items-center gap-1.5 rounded-full border border-brdr bg-surf2 px-2.5 font-mono text-charcoal transition-colors hover:border-text-s disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Brain size={12} aria-hidden />
              <span>Memory ({memoryFacts.length})</span>
            </button>

            <button
              type="button"
              disabled={isOffline}
              onClick={() => setDocsModalOpen(true)}
              title={
                isOffline
                  ? "Document search disabled while offline — requires active GINI backend"
                  : "Attach or manage local session documents"
              }
              className="inline-flex h-7 items-center gap-1.5 rounded-full border border-brdr bg-surf2 px-2.5 font-mono text-charcoal transition-colors hover:border-text-s disabled:cursor-not-allowed disabled:opacity-45"
            >
              <BookOpen size={12} aria-hidden />
              <span>
                Docs ({(health?.localDocsCount ?? 0) + localDocs.length})
              </span>
            </button>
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

        {(deleteNotice || storageWarning) && (
          <p className="mx-auto mt-1.5 max-w-3xl font-mono text-[11px] text-sage">
            {deleteNotice || storageWarning}
          </p>
        )}
      </div>

      {/* Scrollable Log Area */}
      <div
        ref={scrollRef}
        onScroll={onMessagesScroll}
        className="relative flex-1 overflow-y-auto px-4 py-6 md:px-8"
      >
        <div
          role="log"
          aria-live="off"
          aria-busy={loading}
          aria-label="Conversation with GINI"
          className="mx-auto flex w-full max-w-3xl flex-col gap-4"
        >
          <div className="msg-in max-w-[85%] rounded-2xl bg-surf2 px-4 py-3 text-[15px] leading-relaxed text-charcoal">
            {COPY.gini.welcome}
          </div>

          {messages.length === 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
              {GINI_STARTER_PROMPTS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => {
                    setInput(s);
                    void send(s);
                  }}
                  className="min-h-[44px] rounded-full border border-brdr px-4 py-2 text-left text-[13px] text-charcoal transition-colors duration-fast hover:bg-surf2"
                >
                  {s}
                </button>
              ))}
            </div>
          )}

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
                      ? COPY.gini.offlineHeadline
                      : "GINI is running in degraded mode"}
                  </p>
                  <p className="mt-1 text-text-s">{statusReason}</p>
                  <p className="mt-2 text-text-s">
                    <span className="font-medium text-charcoal">
                      Memory &amp; document search:
                    </span>{" "}
                    disabled while offline because they require an active local GINI server.
                  </p>
                  <p className="mt-1.5 text-text-s">
                    <span className="font-medium text-charcoal">
                      What still works:
                    </span>{" "}
                    {COPY.gini.offlineWhatWorks}
                  </p>
                  <div className="mt-2.5 rounded-lg border border-brdr bg-bg px-3 py-2 text-[12px] text-text-s">
                    <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-charcoal">
                      Running GINI locally on your machine
                    </p>
                    <ol className="mt-1 list-decimal space-y-0.5 pl-4">
                      <li>
                        Start the local VIDYA GINI backend with{" "}
                        <code className="text-charcoal">anna-1</code> on{" "}
                        <code className="text-charcoal">http://127.0.0.1:8000</code>.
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
                  onClick={() => void runHealthProbe(true)}
                  className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-brdr bg-bg px-3.5 font-mono text-[11px] font-medium text-charcoal transition-colors hover:border-saffron hover:bg-cream"
                >
                  <RefreshCw size={12} aria-hidden />
                  <span>Retry</span>
                </button>
              </div>
            </div>
          )}

          {messages.map((m, i) =>
            m.role === "user" ? (
              <div
                key={m.id}
                className="msg-in ml-auto max-w-[85%] rounded-2xl bg-sage px-4 py-3 text-[15px] leading-relaxed text-white"
              >
                <div className="whitespace-pre-wrap">{m.text}</div>
                <p className="mt-1 text-right font-mono text-[10px] opacity-80">
                  {m.timestamp}
                </p>
              </div>
            ) : (
              <div
                key={m.id}
                className="msg-in max-w-[88%] rounded-2xl bg-surf2 px-4 py-3 text-charcoal"
              >
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    {m.offlineAnswer && (
                      <span className="inline-block rounded-full border border-saffron/50 bg-bg px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-saffron">
                        Offline answer
                      </span>
                    )}
                    {m.engineLabel && (
                      <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-text-s">
                        {m.engineLabel
                          .replace(/ollama/gi, "local-ai")
                          .replace(/llamacpp/gi, "local-ai")}
                      </span>
                    )}
                  </div>
                  <span className="font-mono text-[10px] text-text-s">
                    {m.timestamp}
                  </span>
                </div>

                <GiniMarkdown content={m.text} />

                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-brdr pt-2">
                  <button
                    type="button"
                    onClick={() => void copyMessage(m.id, m.text)}
                    aria-label="Copy response"
                    className="inline-flex h-8 items-center gap-1 rounded-full border border-brdr bg-bg px-2.5 font-mono text-[10px] text-text-s transition-colors hover:text-charcoal"
                  >
                    {copiedId === m.id ? (
                      <>
                        <Check size={11} aria-hidden />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <ClipboardCopy size={11} aria-hidden />
                        <span>Copy</span>
                      </>
                    )}
                  </button>

                  {i > 0 && messages[i - 1]?.role === "user" && (
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() =>
                        void send(messages[i - 1].text, {
                          replaceFromIndex: i - 1,
                        })
                      }
                      aria-label="Regenerate response"
                      className="inline-flex h-8 items-center gap-1 rounded-full border border-brdr bg-bg px-2.5 font-mono text-[10px] text-text-s transition-colors hover:text-charcoal disabled:opacity-45"
                    >
                      <RefreshCw size={11} aria-hidden />
                      <span>Regenerate</span>
                    </button>
                  )}
                </div>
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

        {showJumpBottom && (
          <div className="sticky bottom-3 flex justify-center">
            <button
              type="button"
              onClick={() => scrollToLatest(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-brdr bg-card px-3.5 py-1.5 font-mono text-xs text-charcoal shadow-md hover:border-text-s"
            >
              <ArrowDown size={13} aria-hidden />
              <span>Jump to latest</span>
            </button>
          </div>
        )}
      </div>

      {/* Composer */}
      <div className="border-t border-brdr px-4 py-3 pb-[calc(12px+env(safe-area-inset-bottom))] md:px-8">
        <div className="mx-auto w-full max-w-3xl">
          <div
            className={`flex items-end gap-2 rounded-3xl border border-brdr bg-surf2 px-4 py-2 transition-all duration-fast ${
              isOffline
                ? "opacity-75"
                : "focus-within:border-sage focus-within:shadow-[0_0_0_3px_rgba(139,158,125,0.25)]"
            }`}
          >
            <textarea
              ref={taRef}
              rows={1}
              value={input}
              maxLength={MAX_INPUT_CHARS}
              disabled={isOffline}
              placeholder={
                isOffline
                  ? "Full chat disabled offline — tap any starter chip above."
                  : "Ask GINI anything…"
              }
              aria-label="Ask GINI anything"
              onChange={(e) => {
                setInput(e.target.value.slice(0, MAX_INPUT_CHARS));
                autoGrow();
              }}
              onPaste={(e) => {
                const pasted = e.clipboardData.getData("text");
                if (input.length + pasted.length > MAX_INPUT_CHARS) {
                  e.preventDefault();
                  const next = `${input}${pasted}`.slice(0, MAX_INPUT_CHARS);
                  setInput(next);
                  requestAnimationFrame(() => autoGrow());
                }
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void send(input);
                }
              }}
              className="max-h-[120px] min-w-0 flex-1 resize-none overflow-hidden bg-transparent py-2 text-[15px] leading-relaxed text-charcoal outline-none placeholder:text-text-s disabled:cursor-not-allowed"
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
                disabled={isOffline || !input.trim()}
                aria-label="Send message"
                className="mb-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-full bg-sage text-white transition-all duration-fast hover:bg-sage-dk active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ArrowUp size={18} aria-hidden />
              </button>
            )}
          </div>

          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 px-2 text-[11px] text-text-s">
            <span>
              {isOffline ? COPY.gini.offlineInputNotice : COPY.gini.disclaimer}
            </span>
            <span className="font-mono tabular-nums">
              {input.length}/{MAX_INPUT_CHARS}
            </span>
          </div>
        </div>
      </div>

      {/* Memory Manager Dialog (list, edit, delete one, delete all) */}
      <Dialog
        open={memoryModalOpen}
        onClose={() => {
          setEditingIndex(null);
          setMemoryModalOpen(false);
        }}
        title="GINI Memory"
        description={`${COPY.gini.privacyStatement} Edit or remove facts below.`}
      >
        <div className="space-y-4">
          {memoryFacts.length === 0 ? (
            <p className="rounded-lg border border-brdr bg-bg p-4 text-sm text-text-s">
              No saved facts yet. Tell GINI{" "}
              <code className="font-mono text-charcoal">
                remember my favorite editor is Neovim
              </code>{" "}
              during an online session.
            </p>
          ) : (
            <ul className="max-h-72 space-y-2 overflow-y-auto">
              {memoryFacts.map((fact, idx) => (
                <li
                  key={`${fact.category}-${fact.topic}-${idx}`}
                  className="rounded-lg border border-brdr bg-bg p-3 text-sm"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-sage">
                        {fact.category} · {fact.topic}
                      </span>
                      {editingIndex === idx ? (
                        <div className="mt-2 flex items-center gap-2">
                          <input
                            type="text"
                            aria-label={`Edit value for ${fact.topic}`}
                            value={editingValue}
                            onChange={(e) => setEditingValue(e.target.value)}
                            className="h-9 flex-1 rounded-md border border-brdr bg-surf2 px-2.5 text-sm text-charcoal"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const next = memoryFacts.map((f, i) =>
                                i === idx ? { ...f, value: editingValue.trim() || f.value } : f,
                              );
                              setMemoryFacts(next);
                              persistMemory(userId, next);
                              setEditingIndex(null);
                            }}
                            className="rounded-full bg-sage px-3 py-1 font-mono text-xs font-semibold text-white"
                          >
                            Save
                          </button>
                        </div>
                      ) : (
                        <p className="mt-1 break-words text-charcoal">
                          {fact.value}
                        </p>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        aria-label={`Edit ${fact.topic}`}
                        onClick={() => {
                          setEditingIndex(idx);
                          setEditingValue(fact.value);
                        }}
                        className="grid h-8 w-8 place-items-center rounded-full border border-brdr text-text-s hover:text-charcoal"
                      >
                        <Pencil size={12} aria-hidden />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${fact.topic}`}
                        onClick={() => {
                          const next = memoryFacts.filter((_, i) => i !== idx);
                          setMemoryFacts(next);
                          persistMemory(userId, next);
                        }}
                        className="grid h-8 w-8 place-items-center rounded-full border border-brdr text-text-s hover:border-danger hover:text-danger"
                      >
                        <Trash2 size={12} aria-hidden />
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-brdr pt-4">
            <Link
              href="/privacy"
              className="text-xs text-text-s underline underline-offset-4 hover:text-charcoal"
            >
              Read Privacy Policy
            </Link>
            <button
              type="button"
              onClick={handleDeleteLocalData}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#A05252] px-4 font-mono text-xs font-semibold text-white hover:opacity-90"
            >
              <Trash2 size={12} aria-hidden />
              <span>Delete all memory</span>
            </button>
          </div>
        </div>
      </Dialog>

      {/* Documents Manager Dialog */}
      <Dialog
        open={docsModalOpen}
        onClose={() => setDocsModalOpen(false)}
        title="GINI Documents"
        description="Attach up to 5 plain-text files (.txt, .md, .csv, .json, max 256 KB each) for this session, or query local server documents."
      >
        <div className="space-y-4">
          <div className="rounded-lg border border-brdr bg-bg p-3 text-xs text-text-s">
            <p>
              <strong className="text-charcoal">Where it is stored:</strong>{" "}
              Session uploads stay in browser memory for this tab only and clear
              when you remove them or close the tab. Self-hosted documents on
              your local backend ({health?.localDocsCount ?? 0} indexed) stay on
              your machine.{" "}
              <Link href="/privacy" className="underline underline-offset-4">
                Privacy details
              </Link>
              .
            </p>
          </div>

          <label className="flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-brdr bg-bg px-4 py-3 text-sm font-medium text-charcoal hover:border-sage">
            <Upload size={15} aria-hidden />
            <span>Upload UTF-8 document (.txt, .md, .csv, .json)</span>
            <input
              type="file"
              accept=".txt,.md,.csv,.json,text/plain,text/markdown,text/csv,application/json"
              className="sr-only"
              onChange={(e) => {
                void handleDocUpload(e.target.files);
                e.target.value = "";
              }}
            />
          </label>

          {docProgress !== null && (
            <ProgressBar value={docProgress} label="Reading document" />
          )}

          {docError && (
            <p role="alert" className="text-xs text-[#E8A9A9]">
              {docError}
            </p>
          )}

          {localDocs.length === 0 ? (
            <p className="text-xs text-text-s">
              No session documents attached yet.
            </p>
          ) : (
            <ul className="space-y-2">
              {localDocs.map((doc) => (
                <li
                  key={doc.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-brdr bg-bg px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-mono font-semibold text-charcoal">
                      {doc.name}
                    </p>
                    <p className="text-text-s">
                      {(doc.bytes / 1024).toFixed(1)} KB
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label={`Remove ${doc.name}`}
                    onClick={() =>
                      setLocalDocs((prev) => prev.filter((d) => d.id !== doc.id))
                    }
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-brdr text-text-s hover:border-danger hover:text-danger"
                  >
                    <Trash2 size={12} aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Dialog>
    </div>
  );
}
