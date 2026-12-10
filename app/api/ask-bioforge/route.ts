import { NextResponse } from "next/server";
import {
  clientIp,
  createRateLimiter,
  forwardToProduction,
  isAllowedOrigin,
  shouldForwardToProduction,
} from "@/lib/api-guard";
import { askBioForge, LLMConfigError, LLMUpstreamError } from "@/lib/bioforge/llm";

/**
 * Ask Bio Forge — learning-only biology Q&A.
 *
 * POST /api/ask-bioforge  { question }
 *   → 200 { answer }
 *   → 400 invalid input · 403 foreign origin · 405 wrong method · 429 limited
 *   → 503 not configured (no AI key yet) · 500 provider unavailable
 */

export const dynamic = "force-dynamic";

const isRateLimited = createRateLimiter(10, 60_000);

export async function POST(req: Request) {
  if (!isAllowedOrigin(req)) {
    return NextResponse.json({ error: "Bio Forge is unavailable right now." }, { status: 403 });
  }
  if (isRateLimited(clientIp(req))) {
    return NextResponse.json(
      { error: "Bio Forge is a little busy right now. Please try again in a moment." },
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
  const question = (body as { question?: unknown })?.question;
  if (typeof question !== "string" || question.trim().length < 3 || question.trim().length > 300) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  try {
    const answer = await askBioForge(question.trim().slice(0, 300));
    return NextResponse.json(
      { answer },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (err) {
    if (err instanceof LLMConfigError) {
      // distinct, honest state: the feature exists but the key isn't added yet
      return NextResponse.json(
        { error: "Ask Bio Forge is not configured yet — the AI key hasn't been added." },
        { status: 503 },
      );
    }
    if (err instanceof LLMUpstreamError) {
      console.error(`[ask-bioforge] upstream failure: ${(err as Error).message}`);
    } else {
      console.error("[ask-bioforge] unexpected failure");
    }
    return NextResponse.json(
      { error: "Bio Forge is unavailable right now. Please try again." },
      { status: 500 },
    );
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
