import { NextResponse } from "next/server";
import { clientIp, createRateLimiter, isAllowedOrigin } from "@/lib/api-guard";
import { createJam, JamError, joinJam } from "@/lib/echofy/jam-store";
import type { EchofyTrack } from "@/lib/echofy/types";

export const dynamic = "force-dynamic";

const isRateLimited = createRateLimiter(30, 60_000);
const isJoinRateLimited = createRateLimiter(12, 60_000);

export async function POST(req: Request) {
  if (!isAllowedOrigin(req)) {
    return NextResponse.json(
      { error: "Jam is unavailable right now." },
      { status: 403 },
    );
  }
  if (isRateLimited(clientIp(req))) {
    return NextResponse.json(
      { error: "Too many Jam requests. Please wait a moment." },
      { status: 429, headers: { "Retry-After": "60" } },
    );
  }

  let body: Record<string, unknown>;
  try {
    const parsed = (await req.json()) as unknown;
    if (!parsed || typeof parsed !== "object") throw new Error("bad body");
    body = parsed as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const action = body.action;
  try {
    if (action === "create") {
      const result = createJam({
        hostName: typeof body.hostName === "string" ? body.hostName : undefined,
        track: (body.track as EchofyTrack | null | undefined) ?? null,
        queue: Array.isArray(body.queue) ? (body.queue as EchofyTrack[]) : [],
        index: typeof body.index === "number" ? body.index : -1,
        isPlaying: Boolean(body.isPlaying),
        position: typeof body.position === "number" ? body.position : 0,
      });
      return NextResponse.json(result, {
        headers: { "Cache-Control": "no-store" },
      });
    }

    if (action === "join") {
      if (isJoinRateLimited(clientIp(req))) {
        return NextResponse.json(
          { error: "Too many Jam join attempts. Please wait a minute and try again." },
          { status: 429, headers: { "Retry-After": "60" } },
        );
      }
      const code = typeof body.code === "string" ? body.code : "";
      const result = joinJam({
        code,
        name: typeof body.name === "string" ? body.name : undefined,
        memberId: typeof body.memberId === "string" ? body.memberId : undefined,
      });
      return NextResponse.json(result, {
        headers: { "Cache-Control": "no-store" },
      });
    }

    return NextResponse.json({ error: "Unknown Jam action." }, { status: 400 });
  } catch (err) {
    if (err instanceof JamError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Could not process Jam request." },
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
