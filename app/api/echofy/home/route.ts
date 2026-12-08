import { NextResponse } from "next/server";
import {
  isAllowedOrigin,
  clientIp,
  createRateLimiter,
} from "@/lib/api-guard";
import { fetchHome } from "@/lib/echofy/innertube";

/**
 * ECHOFY home feed endpoint.
 *
 * POST /api/echofy/home  {}  →  200 { shelves }
 *   → 403 foreign origin · 405 wrong method · 429 limited
 *
 * Key-free: InnerTube is queried server-side, exactly like the Echofy
 * Android app does on device.
 */

export const dynamic = "force-dynamic";

const isRateLimited = createRateLimiter(20, 60_000);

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

  try {
    const shelves = await fetchHome();
    return NextResponse.json({ shelves }, { headers: { "Cache-Control": "no-store" } });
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
