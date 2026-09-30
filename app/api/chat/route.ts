import { NextResponse } from "next/server";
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

const PRODUCTION_HOST = "vidya-frontend-red.vercel.app";
const MAX_MESSAGES = 20;
const MAX_CONTENT = 2000;
const RATE_LIMIT = 20;
const RATE_WINDOW_MS = 60_000;

const GENERIC_ERROR = "GINI is unavailable right now. Please try again.";
const RATE_LIMITED =
  "GINI is a little busy right now. Please try again in a moment.";

/* ── origin check — only our own site may call this ─────────────── */

function isAllowedOrigin(req: Request): boolean {
  const header = req.headers.get("origin") ?? req.headers.get("referer");
  if (!header) return false;
  let host: string;
  try {
    host = new URL(header).host;
  } catch {
    return false;
  }
  if (host === PRODUCTION_HOST) return true;
  if (host === "localhost:3000" || host === "127.0.0.1:3000") return true;
  // Strict preview allowlist: Vercel injects VERCEL_URL (deployment host)
  // and VERCEL_BRANCH_URL (branch alias) per deployment — no wildcards.
  const vercelUrl = process.env.VERCEL_URL;
  if (vercelUrl && host === vercelUrl.replace(/^https?:\/\//, "")) return true;
  const branchUrl = process.env.VERCEL_BRANCH_URL;
  if (branchUrl && host === branchUrl.replace(/^https?:\/\//, "")) return true;
  return false;
}

/* ── in-memory rate limiter (per serverless instance) ───────────── */
/* Limits: state lives per warm instance and resets on cold start, so the
 * effective global limit is (20/min × instances). Swap for Upstash Redis /
 * Vercel KV if stricter global limiting becomes necessary. */

const hits = new Map<string, { count: number; resetAt: number }>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = hits.get(ip);
  if (!entry || entry.resetAt <= now) {
    hits.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    if (hits.size > 1000) {
      // opportunistic cleanup so the map can't grow unbounded
      for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k);
    }
    return false;
  }
  entry.count += 1;
  return entry.count > RATE_LIMIT;
}

function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  return fwd?.split(",")[0]?.trim() || "unknown";
}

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
      // Key not configured yet — say so in the server log only.
      console.error("[chat] not configured");
    } else if (err instanceof LLMUpstreamError) {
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
