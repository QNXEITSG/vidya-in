import { NextResponse } from "next/server";
import {
  isAllowedOrigin,
  clientIp,
  createRateLimiter,
} from "@/lib/api-guard";
import { browseCollection, fetchQueue } from "@/lib/echofy/innertube";

/**
 * ECHOFY context endpoints: album/playlist pages and the autoplay queue.
 *
 * POST /api/echofy/browse  { browseId }   →  200 { title, subtitle, thumbnail, kind, tracks }
 * POST /api/echofy/browse  { videoId }    →  200 { queue }  (autoplay radio)
 *   → 400 invalid input · 403 foreign origin · 405 wrong method · 429 limited
 */

export const dynamic = "force-dynamic";

const isRateLimited = createRateLimiter(40, 60_000);

export async function POST(req: Request) {
  if (!isAllowedOrigin(req)) {
    return NextResponse.json({ error: "Sangeet is unavailable right now." }, { status: 403 });
  }
  if (isRateLimited(clientIp(req))) {
    return NextResponse.json(
      { error: "Sangeet is a little busy right now. Please try again in a moment." },
      { status: 429, headers: { "Retry-After": "60" } },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const videoId =
    typeof body === "object" && body !== null && "videoId" in body
      ? String((body as { videoId: unknown }).videoId)
      : "";
  const browseId =
    typeof body === "object" && body !== null && "browseId" in body
      ? String((body as { browseId: unknown }).browseId)
      : "";

  try {
    if (videoId && /^[\w-]{11}$/.test(videoId)) {
      const queue = await fetchQueue(videoId);
      return NextResponse.json({ queue }, { headers: { "Cache-Control": "no-store" } });
    }
    if (browseId && /^(MPREb|VL)[\w-]+$/.test(browseId)) {
      const result = await browseCollection(browseId);
      return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
    }
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  } catch {
    return NextResponse.json(
      { error: "Could not reach YouTube Music. Please try again." },
      { status: 502 },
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
