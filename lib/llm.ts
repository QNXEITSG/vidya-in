/**
 * GINI's local-first backend integration (replaces the old Groq/Vercel API).
 *
 * Priority order:
 *   1. Local/configured `d:\vidya\gini\server\app.py` server (`GINI_SERVER_URL`,
 *      default `http://127.0.0.1:8000`) — uses its full SQLite memory, RAG,
 *      fast_tools, and Ollama (`anna-1`) / llama.cpp runtime.
 *   2. Built-in TypeScript port of `d:\vidya\gini\server`:
 *      - Instant offline fast-path & strict RPN arithmetic (`fast-tools.ts`)
 *      - Local document RAG (`local-docs.ts` reading `d:\vidya\gini\server\data\documents`)
 *      - Direct Ollama (`GINI_OLLAMA_URL`, default `http://127.0.0.1:11434`) using
 *        `anna-1` (fallback `qwen2.5:1.5b`) or `llama.cpp` (`GINI_LLAMACPP_URL`).
 */

import {
  tryFastpath,
  tryMath,
  tryMemoryIntent,
  type MemoryFact,
} from "./gini/fast-tools";
import { countLocalDocs, searchLocalDocs } from "./gini/local-docs";

export type ChatMessage = { role: "user" | "assistant"; content: string };

export class LLMConfigError extends Error {}
export class LLMUpstreamError extends Error {}

export type GiniReplyResult = {
  reply: string;
  source: string;
  model: string | null;
  sessionId?: string;
  newFact?: MemoryFact;
};

export type GiniHealthStatus = {
  status: "healthy" | "degraded";
  backend: "gini-server" | "ollama" | "llamacpp" | "offline-fastpath";
  model: string | null;
  localDocsCount: number;
  detail?: string;
};

const DEFAULT_GINI_SERVER_URL = "http://127.0.0.1:8000";
const DEFAULT_OLLAMA_URL = "http://127.0.0.1:11434";
const DEFAULT_LLAMACPP_URL = "http://127.0.0.1:8080";
const DEFAULT_MODEL = "anna-1";
const FALLBACK_MODEL = "qwen2.5:1.5b";
const TIMEOUT_MS = 90_000;

const SYSTEM_PROMPT = [
  "You are GINI, VIDYA's local AI assistant.",
  "VIDYA is an Indian technology company building independent, long-term technology.",
  "VIDYA's website apps include TYPE.IN (New Launch tactile typewriter & poetry studio), Sangeet (audio intelligence music player with Start a Jam), BIO FORGE (biology sequence tools & Q&A), PLANNER (strategic planning), CALCULATOR (symbolic math reasoning & camera OCR), and VIDYA × SPACE (interactive cosmos).",
  "Guidelines: Be clear, warm, honest, and concise. Mirror the user's language (English or Hinglish). Never invent facts or claim capabilities you do not have.",
].join(" ");

function giniServerUrl(): string {
  return (process.env.GINI_SERVER_URL || DEFAULT_GINI_SERVER_URL).replace(/\/+$/, "");
}

function ollamaUrl(): string {
  return (process.env.GINI_OLLAMA_URL || DEFAULT_OLLAMA_URL).replace(/\/+$/, "");
}

function llamacppUrl(): string {
  return (process.env.GINI_LLAMACPP_URL || DEFAULT_LLAMACPP_URL).replace(/\/+$/, "");
}

function runtimeMode(): "ollama" | "llamacpp" {
  return (process.env.GINI_RUNTIME || "ollama").trim().toLowerCase() === "llamacpp"
    ? "llamacpp"
    : "ollama";
}

function configuredModel(): string {
  return (process.env.GINI_MODEL || DEFAULT_MODEL).trim();
}

// Per-user guest cookie cache when talking to d:\vidya\gini\server\app.py
const guestCookieCache = new Map<string, string>();

async function acquireGiniServerCookie(
  baseUrl: string,
  userId: string,
): Promise<string | null> {
  const cached = guestCookieCache.get(userId);
  if (cached) return cached;
  try {
    const res = await fetch(`${baseUrl}/auth/guest`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "VIDYA Web Visitor" }),
      signal: AbortSignal.timeout(2500),
    });
    if (!res.ok) return null;
    const setCookie = res.headers.get("set-cookie") ?? "";
    const match = setCookie.match(/gini_session=([^;]+)/);
    if (match?.[1]) {
      const cookie = `gini_session=${match[1]}`;
      guestCookieCache.set(userId, cookie);
      return cookie;
    }
    return null;
  } catch {
    return null;
  }
}

async function tryGiniPythonServer(params: {
  messages: ChatMessage[];
  userId: string;
  sessionId?: string;
}): Promise<GiniReplyResult | null> {
  const baseUrl = giniServerUrl();
  const latest = params.messages[params.messages.length - 1]?.content ?? "";
  let cookie = guestCookieCache.get(params.userId) ?? null;

  const sendChat = async (sessionCookie: string | null) => {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (sessionCookie) headers.Cookie = sessionCookie;
    return fetch(`${baseUrl}/chat`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        message: latest,
        messages: params.messages,
        user_id: params.userId,
        session_id: params.sessionId,
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  };

  let res: Response;
  try {
    res = await sendChat(cookie);
    if (res.status === 401) {
      guestCookieCache.delete(params.userId);
      cookie = await acquireGiniServerCookie(baseUrl, params.userId);
      if (cookie) {
        res = await sendChat(cookie);
      }
    }
  } catch {
    // Python server is not running on :8000 — fall back to built-in pipeline + Ollama
    return null;
  }

  if (!res.ok) {
    return null;
  }

  const data = (await res.json().catch(() => null)) as {
    response?: string;
    source?: string;
    model?: string | null;
    session_id?: string;
  } | null;

  if (!data?.response) return null;
  return {
    reply: data.response,
    source: data.source || "gini-server",
    model: data.model ?? null,
    sessionId: data.session_id,
  };
}

async function resolveOllamaModel(): Promise<{ reachable: boolean; model: string }> {
  const target = configuredModel();
  try {
    const res = await fetch(`${ollamaUrl()}/api/tags`, {
      method: "GET",
      signal: AbortSignal.timeout(2000),
    });
    if (!res.ok) return { reachable: false, model: target };
    const data = (await res.json().catch(() => null)) as {
      models?: Array<{ name?: string }>;
    } | null;
    const installed = (data?.models ?? [])
      .map((m) => m.name || "")
      .filter(Boolean);
    const hasTarget = installed.some(
      (m) => m === target || m.startsWith(`${target}:`),
    );
    if (hasTarget) return { reachable: true, model: target };
    const hasFallback = installed.some(
      (m) => m === FALLBACK_MODEL || m.startsWith(`${FALLBACK_MODEL}:`),
    );
    if (hasFallback && !process.env.GINI_MODEL) {
      return { reachable: true, model: FALLBACK_MODEL };
    }
    return { reachable: true, model: installed[0] || target };
  } catch {
    return { reachable: false, model: target };
  }
}

export async function getGiniBackendStatus(): Promise<GiniHealthStatus> {
  const docsCount = countLocalDocs();

  const [pyProbe, llamaProbe, ollamaProbe] = await Promise.all([
    fetch(`${giniServerUrl()}/health`, {
      method: "GET",
      signal: AbortSignal.timeout(1500),
    })
      .then(async (res) => {
        if (!res.ok) return null;
        return (await res.json().catch(() => null)) as {
          status?: string;
          local_model?: string;
          local_docs_count?: number;
        } | null;
      })
      .catch(() => null),
    runtimeMode() === "llamacpp"
      ? fetch(`${llamacppUrl()}/health`, {
          method: "GET",
          signal: AbortSignal.timeout(1500),
        })
          .then((res) => res.ok)
          .catch(() => false)
      : Promise.resolve(false),
    resolveOllamaModel(),
  ]);

  if (pyProbe) {
    return {
      status: pyProbe.status === "healthy" ? "healthy" : "degraded",
      backend: "gini-server",
      model: pyProbe.local_model ?? configuredModel(),
      localDocsCount: pyProbe.local_docs_count ?? docsCount,
    };
  }

  if (llamaProbe) {
    return {
      status: "healthy",
      backend: "llamacpp",
      model: configuredModel(),
      localDocsCount: docsCount,
    };
  }

  if (ollamaProbe.reachable) {
    return {
      status: "healthy",
      backend: "ollama",
      model: ollamaProbe.model,
      localDocsCount: docsCount,
    };
  }

  return {
    status: "degraded",
    backend: "offline-fastpath",
    model: null,
    localDocsCount: docsCount,
    detail:
      "Local GINI backend is offline. Built-in knowledge, local docs, memory, and exact math remain active.",
  };
}

export async function generateReply(
  messages: ChatMessage[],
  options?: {
    userId?: string;
    sessionId?: string;
    memoryFacts?: MemoryFact[];
  },
): Promise<GiniReplyResult> {
  const userId = options?.userId?.trim() || "web_visitor";
  const memoryFacts = options?.memoryFacts ?? [];
  const latestUserMsg =
    [...messages].reverse().find((m) => m.role === "user")?.content.trim() ?? "";

  // 1. Prefer the d:\vidya\gini Python server if it is running
  const pyResult = await tryGiniPythonServer({
    messages,
    userId,
    sessionId: options?.sessionId,
  });
  if (pyResult) return pyResult;

  // 2. Instant offline fast-path, strict math, and memory commands
  const fast = tryFastpath(latestUserMsg);
  if (fast !== null) {
    return { reply: fast, source: "fastpath", model: null };
  }

  const mathAns = tryMath(latestUserMsg);
  if (mathAns !== null) {
    return { reply: mathAns, source: "math", model: null };
  }

  const memAns = tryMemoryIntent(latestUserMsg, memoryFacts);
  if (memAns !== null) {
    return {
      reply: memAns.reply,
      source: "memory",
      model: null,
      newFact: memAns.newFact,
    };
  }

  // 3. Assemble system prompt + memory + local docs RAG (matching d:\vidya\gini\server\app.py)
  const systemParts = [SYSTEM_PROMPT];
  if (memoryFacts.length > 0) {
    systemParts.push(
      "Remembered details about this user:\n" +
        memoryFacts
          .slice(0, 8)
          .map((f) => `- [${f.category}] ${f.topic}: ${f.value}`)
          .join("\n"),
    );
  }

  const docHits = searchLocalDocs(latestUserMsg, 3);
  if (docHits.length > 0) {
    systemParts.push(
      "Relevant excerpts from GINI's local knowledge library:\n" +
        docHits
          .map((h) => `[${h.source} | ${h.author} | ${h.chapter}] ${h.text}`)
          .join("\n"),
    );
  }

  const fullMessages = [
    { role: "system", content: systemParts.join("\n\n") },
    ...messages.slice(-20),
  ];

  // 4. Local llama.cpp or Ollama inference
  if (runtimeMode() === "llamacpp") {
    const model = configuredModel();
    let res: Response;
    try {
      res = await fetch(`${llamacppUrl()}/v1/chat/completions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model,
          messages: fullMessages,
          temperature: 0.7,
          max_tokens: 1024,
          stream: false,
        }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch {
      throw new LLMConfigError("Local llama.cpp server is unreachable.");
    }
    if (!res.ok) throw new LLMUpstreamError(`llamacpp status ${res.status}`);
    const data = (await res.json().catch(() => null)) as {
      choices?: Array<{ message?: { content?: string } }>;
    } | null;
    const reply = data?.choices?.[0]?.message?.content?.trim();
    if (!reply) throw new LLMUpstreamError("llamacpp returned empty content");
    return {
      reply,
      source: docHits.length > 0 ? "llamacpp+local-docs" : "llamacpp",
      model,
    };
  }

  const ollama = await resolveOllamaModel();
  if (!ollama.reachable) {
    if (docHits.length > 0) {
      const summary = docHits
        .map((h) => `[${h.source}] ${h.text}`)
        .join("\n\n");
      return {
        reply: `From GINI's knowledge documents:\n\n${summary}`,
        source: "local-docs",
        model: null,
      };
    }

    return {
      reply: [
        "GINI's full local neural model (`anna-1`) runs inside VIDYA's local GINI backend and is not currently reachable from this cloud host.",
        "",
        "Right now, you can ask about **VIDYA**, **TYPE.IN**, **Sangeet / Start a Jam**, **BIO FORGE**, **PLANNER**, **CALCULATOR**, **VIDYA × SPACE**, solve math expressions, or save/recall personal memory (`remember ...`).",
        "",
        "To connect full open-ended `anna-1` inference on your PC, start the local GINI server — this page automatically detects `http://127.0.0.1:8000` when active (or expose it via `GINI_SERVER_URL`).",
      ].join("\n"),
      source: "offline-fastpath",
      model: null,
    };
  }

  let res: Response;
  try {
    res = await fetch(`${ollamaUrl()}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: ollama.model,
        messages: fullMessages,
        stream: false,
        options: {
          temperature: 0.7,
          num_predict: 1024,
          num_ctx: 2048,
          num_gpu: Number(process.env.GINI_NUM_GPU ?? "0"),
        },
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (err) {
    if ((err as Error)?.name === "AbortError") {
      throw new LLMUpstreamError("Ollama timeout");
    }
    throw new LLMUpstreamError("Ollama unreachable");
  }

  if (!res.ok) {
    throw new LLMUpstreamError(`Ollama status ${res.status}`);
  }

  const data = (await res.json().catch(() => null)) as {
    error?: string;
    message?: { content?: string };
  } | null;
  if (data?.error) {
    throw new LLMUpstreamError(data.error);
  }
  const reply = data?.message?.content?.trim();
  if (!reply) {
    throw new LLMUpstreamError("Ollama returned no content");
  }

  return {
    reply,
    source: docHits.length > 0 ? "local-ai+local-docs" : "local-ai",
    model: ollama.model,
  };
}
