import { NextResponse } from "next/server";
import { clientIp, createRateLimiter, isAllowedOrigin } from "@/lib/api-guard";
import {
  getJamState,
  heartbeatJam,
  JamError,
  leaveOrEndJam,
  subscribeJam,
  syncJamAsHost,
} from "@/lib/echofy/jam-store";
import type { EchofyTrack } from "@/lib/echofy/types";

export const dynamic = "force-dynamic";

const isRateLimited = createRateLimiter(180, 60_000);

export async function GET(
  req: Request,
  context: { params: Promise<{ code: string }> },
) {
  const { code = "" } = await context.params;
  const url = new URL(req.url);
  const wantsStream =
    url.searchParams.get("stream") === "1" ||
    (req.headers.get("accept") ?? "").includes("text/event-stream");

  let initial;
  try {
    initial = getJamState(code);
  } catch (err) {
    if (err instanceof JamError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Jam unavailable." }, { status: 500 });
  }

  if (!wantsStream) {
    return NextResponse.json(
      { jam: initial },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  const encoder = new TextEncoder();
  let cleanup = () => {};

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const pushState = (payload: unknown) => {
        try {
          controller.enqueue(
            encoder.encode(`event: state\ndata: ${JSON.stringify(payload)}\n\n`),
          );
        } catch {
          // stream closed
        }
      };

      pushState(initial);

      const unsub = subscribeJam(code, (snapshot) => {
        pushState(snapshot);
      });

      const keepalive = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(": keepalive\n\n"));
        } catch {
          // ignore
        }
      }, 15_000);

      const onAbort = () => {
        cleanup();
      };

      cleanup = () => {
        clearInterval(keepalive);
        unsub();
        req.signal.removeEventListener("abort", onAbort);
        try {
          controller.close();
        } catch {
          // already closed
        }
      };

      req.signal.addEventListener("abort", onAbort);
    },
    cancel() {
      cleanup();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}

export async function POST(
  req: Request,
  context: { params: Promise<{ code: string }> },
) {
  if (!isAllowedOrigin(req)) {
    return NextResponse.json(
      { error: "Jam is unavailable right now." },
      { status: 403 },
    );
  }
  if (isRateLimited(clientIp(req))) {
    return NextResponse.json(
      { error: "Too many Jam updates." },
      { status: 429, headers: { "Retry-After": "60" } },
    );
  }

  const { code = "" } = await context.params;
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
    if (action === "sync") {
      const jam = syncJamAsHost({
        code,
        hostToken: typeof body.hostToken === "string" ? body.hostToken : "",
        track: (body.track as EchofyTrack | null | undefined) ?? null,
        queue: Array.isArray(body.queue) ? (body.queue as EchofyTrack[]) : [],
        index: typeof body.index === "number" ? body.index : -1,
        isPlaying: Boolean(body.isPlaying),
        position: typeof body.position === "number" ? body.position : 0,
      });
      return NextResponse.json({ jam }, { headers: { "Cache-Control": "no-store" } });
    }

    if (action === "heartbeat") {
      const jam = heartbeatJam({
        code,
        memberId: typeof body.memberId === "string" ? body.memberId : "",
        hostToken:
          typeof body.hostToken === "string" ? body.hostToken : undefined,
        isPlaying:
          typeof body.isPlaying === "boolean" ? body.isPlaying : undefined,
        position: typeof body.position === "number" ? body.position : undefined,
      });
      return NextResponse.json({ jam }, { headers: { "Cache-Control": "no-store" } });
    }

    if (action === "leave" || action === "end") {
      const jam = leaveOrEndJam({
        code,
        memberId: typeof body.memberId === "string" ? body.memberId : undefined,
        hostToken:
          typeof body.hostToken === "string" ? body.hostToken : undefined,
      });
      return NextResponse.json(
        { jam, ended: jam?.ended ?? true },
        { headers: { "Cache-Control": "no-store" } },
      );
    }

    return NextResponse.json({ error: "Unknown Jam action." }, { status: 400 });
  } catch (err) {
    if (err instanceof JamError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Jam sync failed." },
      { status: 500 },
    );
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
