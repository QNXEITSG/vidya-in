import { NextResponse } from "next/server";
import {
  isAllowedOrigin,
  clientIp,
  createRateLimiter,
  shouldForwardToProduction,
  forwardToProduction,
} from "@/lib/api-guard";
import {
  generateReply,
  LLMConfigError,
  LLMUpstreamError,
  type ChatMessage,
} from "@/lib/llm";

/**
 * GINI chat endpoint — the only thing the browser talks to.
 *
 * POST /api/chat  { messages: [{ role: "user" | "assistant", content }, ...] }
 *   → 200 { reply }
 *   → 400 invalid body · 403 foreign origin · 404/405 wrong method
 *   → 429 rate limited · 500 provider unavailable (generic, always)
 */

export const dynamic = "force-dynamic";

const MAX_MESSAGES = 20;
const MAX_CONTENT = 2000;
const RATE_LIMIT = 20;
const RATE_WINDOW_MS = 60_000;

const GENERIC_ERROR = "GINI is unavailable right now. Please try again.";
const RATE_LIMITED =
  "GINI is a little busy right now. Please try again in a moment.";

const isRateLimited = createRateLimiter(RATE_LIMIT, RATE_WINDOW_MS);

/* ── body validation ────────────────────────────────────────────── */

function parseMessages(body: unknown): ChatMessage[] | null {
  if (!body || typeof body !== "object") return null;
  const raw = (body as { messages?: unknown }).messages;
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > 40) return null;
  const cleaned: ChatMessage[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") return null;
    const role = (item as { role?: unknown }).role;
    const content = (item as { content?: unknown }).content;
    if ((role !== "user" && role !== "assistant") || typeof content !== "string") {
      return null;
    }
    cleaned.push({ role, content: content.slice(0, MAX_CONTENT) });
  }
  return cleaned.slice(-MAX_MESSAGES);
}

/* ── handlers — POST only, everything else is a clean 405 ───────── */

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

  // Local preview without a key: borrow the production deployment's key
  // (which lives in Vercel's environment) by forwarding to it.
  if (shouldForwardToProduction()) {
    return forwardToProduction(req);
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

  try {
    const reply = await generateReply(messages);
    return NextResponse.json(
      { reply },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (err) {
    if (err instanceof LLMConfigError) {
      // Key not configured (e.g. a local preview without Vercel env vars) —
      // honest state, distinct from a failure.
      console.error("[chat] not configured");
      return NextResponse.json(
        { error: "GINI is not configured yet — the AI key hasn't been added." },
        { status: 503 },
      );
    }
    if (err instanceof LLMUpstreamError) {
      console.error(`[chat] upstream failure: ${(err as Error).message}`);
    } else {
      console.error("[chat] unexpected failure");
    }
    return NextResponse.json({ error: GENERIC_ERROR }, { status: 500 });
  }
}

const methodNotAllowed = () =>
  NextResponse.json({ error: "Method not allowed." }, { status: 405 });

export async function GET() {
  return methodNotAllowed();
}
export async function PUT() {
  return methodNotAllowed();
}
export async function PATCH() {
  return methodNotAllowed();
}
export async function DELETE() {
  return methodNotAllowed();
}
