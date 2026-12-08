/**
 * Shared server-route guards — origin allowlist, per-IP rate limiting and
 * client-IP extraction. Used by every AI-backed endpoint.
 */

const PRODUCTION_HOST = "vidyainc.vercel.app";
const LEGACY_HOSTS = new Set(["vidya-frontend-red.vercel.app"]);
const PRODUCTION_URL = "https://vidyainc.vercel.app";

/**
 * Dev-mode helper: when running locally (not on Vercel) without a local
 * GROQ_API_KEY, AI routes forward the request to the production
 * deployment — which holds the key in Vercel's environment — so the key
 * never has to exist on the developer's machine. Never active in
 * production (process.env.VERCEL is set there).
 */
export function shouldForwardToProduction(): boolean {
  return !process.env.GROQ_API_KEY && !process.env.VERCEL;
}

export async function forwardToProduction(req: Request): Promise<Response> {
  const path = new URL(req.url).pathname;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 25_000);
  try {
    const upstream = await fetch(`${PRODUCTION_URL}${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: PRODUCTION_URL,
      },
      body: await req.text(),
      signal: controller.signal,
    });
    const text = await upstream.text();
    return new Response(text, {
      status: upstream.status,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return Response.json(
      { error: "The AI service is unreachable from this preview. Please try again." },
      { status: 503 },
    );
  } finally {
    clearTimeout(timer);
  }
}

export function isAllowedOrigin(req: Request): boolean {
  const header = req.headers.get("origin") ?? req.headers.get("referer");
  if (!header) return false;
  let url: URL;
  try {
    url = new URL(header);
  } catch {
    return false;
  }
  // hostname only — any local port is still the developer's own machine
  const { hostname } = url;
  if (hostname === PRODUCTION_HOST || LEGACY_HOSTS.has(hostname)) return true;
  if (hostname === "localhost" || hostname === "127.0.0.1") return true;
  // Strict preview allowlist: Vercel injects VERCEL_URL (deployment host)
  // and VERCEL_BRANCH_URL (branch alias) per deployment — no wildcards.
  const vercelUrl = process.env.VERCEL_URL;
  if (vercelUrl && hostname === vercelUrl.replace(/^https?:\/\//, "")) return true;
  const branchUrl = process.env.VERCEL_BRANCH_URL;
  if (branchUrl && hostname === branchUrl.replace(/^https?:\/\//, "")) return true;
  return false;
}

export function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  return fwd?.split(",")[0]?.trim() || "unknown";
}

/**
 * Fixed-window in-memory limiter. Limits are per serverless instance and
 * reset on cold start — swap for Upstash Redis / Vercel KV if strict
 * global limiting becomes necessary.
 */
export function createRateLimiter(limit: number, windowMs: number) {
  const hits = new Map<string, { count: number; resetAt: number }>();
  return (ip: string): boolean => {
    const now = Date.now();
    const entry = hits.get(ip);
    if (!entry || entry.resetAt <= now) {
      hits.set(ip, { count: 1, resetAt: now + windowMs });
      if (hits.size > 1000) {
        for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k);
      }
      return false;
    }
    entry.count += 1;
    return entry.count > limit;
  };
}
