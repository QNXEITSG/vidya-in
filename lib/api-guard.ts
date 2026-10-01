/**
 * Shared server-route guards — origin allowlist, per-IP rate limiting and
 * client-IP extraction. Used by every AI-backed endpoint.
 */

const PRODUCTION_HOST = "vidya-frontend-red.vercel.app";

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
  if (hostname === PRODUCTION_HOST) return true;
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
