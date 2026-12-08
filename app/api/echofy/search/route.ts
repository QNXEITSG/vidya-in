import { NextResponse } from "next/server";
import {
  isAllowedOrigin,
  clientIp,
  createRateLimiter,
} from "@/lib/api-guard";
import { searchMusic } from "@/lib/echofy/innertube";

/**
 * ECHOFY search endpoint.
 *
 * POST /api/echofy/search  { query }  →  200 { tracks, albums, artists, playlists }
 *   → 400 invalid input · 403 foreign origin · 405 wrong method · 429 limited
 */

export const dynamic = "force-dynamic";

const isRateLimited = createRateLimiter(30, 60_000);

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
  const query =
    typeof body === "object" && body !== null && "query" in body
      ? String((body as { query: unknown }).query).trim().slice(0, 200)
      : "";
  if (!query) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  try {
    const results = await searchMusic(query);
    return NextResponse.json(results, { headers: { "Cache-Control": "no-store" } });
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
