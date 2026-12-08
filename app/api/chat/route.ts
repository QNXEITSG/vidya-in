import { NextResponse } from "next/server";
import { isAllowedOrigin, clientIp, createRateLimiter } from "@/lib/api-guard";
import {
  generateReply,
  getGiniBackendStatus,
  LLMConfigError,
  LLMUpstreamError,
  type ChatMessage,
} from "@/lib/llm";
import type { MemoryFact } from "@/lib/gini/fast-tools";

/**
 * GINI chat endpoint — wired directly to the local GINI backend
 * (`d:\vidya\gini\server` / local Ollama `anna-1` + fast_tools + local docs RAG).
 *
 * GET  /api/chat  → 200 { status, backend, model, localDocsCount, detail? }
 * POST /api/chat  { messages, userId?, sessionId?, memoryFacts? }
 *   → 200 { reply, source, model, sessionId?, newFact? }
 */

export const dynamic = "force-dynamic";

const MAX_MESSAGES = 20;
const MAX_CONTENT = 2000;
const RATE_LIMIT = 30;
const RATE_WINDOW_MS = 60_000;

const GENERIC_ERROR = "GINI is unavailable right now. Please try again.";
const RATE_LIMITED =
  "GINI is a little busy right now. Please try again in a moment.";

const isRateLimited = createRateLimiter(RATE_LIMIT, RATE_WINDOW_MS);

function parseMessages(body: unknown): ChatMessage[] | null {
  if (!body || typeof body !== "object") return null;
  const raw = (body as { messages?: unknown }).messages;
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > 40) return null;
  const cleaned: ChatMessage[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") return null;
    const role = (item as { role?: unknown }).role;
    const content = (item as { content?: unknown }).content;
    if (
      (role !== "user" && role !== "assistant") ||
      typeof content !== "string"
    ) {
      return null;
    }
    cleaned.push({ role, content: content.slice(0, MAX_CONTENT) });
  }
  return cleaned.slice(-MAX_MESSAGES);
}

function parseFacts(raw: unknown): MemoryFact[] {
  if (!Array.isArray(raw)) return [];
  const out: MemoryFact[] = [];
  for (const item of raw.slice(0, 30)) {
    if (!item || typeof item !== "object") continue;
    const obj = item as Record<string, unknown>;
    if (
      typeof obj.category === "string" &&
      typeof obj.topic === "string" &&
      typeof obj.value === "string"
    ) {
      out.push({
        category: obj.category.slice(0, 40),
        topic: obj.topic.slice(0, 60),
        value: obj.value.slice(0, 300),
      });
    }
  }
  return out;
}

export async function GET() {
  const health = await getGiniBackendStatus();
  return NextResponse.json(health, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request) {
  if (!isAllowedOrigin(req)) {
    return NextResponse.json({ error: GENERIC_ERROR }, { status: 403 });
  }
  if (isRateLimited(clientIp(req))) {
    return NextResponse.json(
      { error: RATE_LIMITED },
      { status: 429, headers: { "Retry-After": "60" } },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const messages = parseMessages(body);
  if (!messages) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const rawObj = body as {
    userId?: unknown;
    sessionId?: unknown;
    memoryFacts?: unknown;
  };
  const userId =
    typeof rawObj.userId === "string" ? rawObj.userId.slice(0, 64) : undefined;
  const sessionId =
    typeof rawObj.sessionId === "string"
      ? rawObj.sessionId.slice(0, 64)
      : undefined;
  const memoryFacts = parseFacts(rawObj.memoryFacts);

  try {
    const result = await generateReply(messages, {
      userId,
      sessionId,
      memoryFacts,
    });
    return NextResponse.json(result, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (err) {
    if (err instanceof LLMConfigError) {
      return NextResponse.json(
        {
          error:
            "Local GINI backend is not running — start Ollama (`anna-1`) or `d:\\vidya\\gini\\start_gini.bat`. Instant math & greetings still work offline.",
        },
        { status: 503 },
      );
    }
    if (err instanceof LLMUpstreamError) {
      console.error(`[chat] local backend error: ${(err as Error).message}`);
    } else {
      console.error("[chat] unexpected failure");
    }
    return NextResponse.json({ error: GENERIC_ERROR }, { status: 500 });
  }
}

const methodNotAllowed = () =>
  NextResponse.json({ error: "Method not allowed." }, { status: 405 });

export async function PUT() {
  return methodNotAllowed();
}
export async function PATCH() {
  return methodNotAllowed();
}
export async function DELETE() {
  return methodNotAllowed();
}
