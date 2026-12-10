import { NextResponse } from "next/server";
import {
  clientIp,
  createRateLimiter,
  forwardToProduction,
  isAllowedOrigin,
  shouldForwardToProduction,
} from "@/lib/api-guard";
import {
  fallbackPlan,
  validatePlanInput,
} from "@/lib/planner/generate";
import {
  generatePlanWithAI,
  LLMConfigError,
  LLMUpstreamError,
} from "@/lib/planner/llm";

/**
 * PLANNER endpoint.
 *
 * POST /api/plan  { goal, deadline, hoursPerDay }
 *   → 200 { plan, source: "ai" | "fallback" }
 *   → 400 invalid input · 403 foreign origin · 405 wrong method · 429 limited
 *
 * The rule-based fallback guarantees a plan even with no AI key — the
 * "source" field tells the UI which planner produced it.
 */

export const dynamic = "force-dynamic";

const isRateLimited = createRateLimiter(10, 60_000);

export async function POST(req: Request) {
  if (!isAllowedOrigin(req)) {
    return NextResponse.json({ error: "PLANNER is unavailable right now." }, { status: 403 });
  }
  if (isRateLimited(clientIp(req))) {
    return NextResponse.json(
      { error: "PLANNER is a little busy right now. Please try again in a moment." },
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
  const input = validatePlanInput(body);
  if (!input) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  let plan;
  let source: "ai" | "fallback";
  if (process.env.GROQ_API_KEY) {
    try {
      plan = await generatePlanWithAI(input);
      source = "ai";
    } catch (err) {
      if (err instanceof LLMConfigError) console.error("[plan] not configured");
      else if (err instanceof LLMUpstreamError) console.error(`[plan] upstream failure: ${(err as Error).message}`);
      else console.error("[plan] unexpected failure");
      plan = fallbackPlan(input);
      source = "fallback";
    }
  } else {
    plan = fallbackPlan(input);
    source = "fallback";
  }

  return NextResponse.json(
    { plan, source },
    { headers: { "Cache-Control": "no-store" } },
  );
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
