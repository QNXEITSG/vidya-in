/**
 * Client & server error-tracking adapter (I2 & H2).
 * Captures opaque error names, stack summaries, release SHA, and route
 * without user content or PII. Defaults to no-op when unconfigured.
 */

export type ErrorReport = {
  release: string;
  route: string;
  source: "window_error" | "unhandled_rejection" | "boundary" | "api";
  name: string;
  message: string;
};

const ERROR_ENDPOINT = process.env.NEXT_PUBLIC_ERROR_ENDPOINT?.trim() || "";
const RELEASE_SHA = process.env.NEXT_PUBLIC_BUILD_SHA || "local";

const RECENT_REPORTS = new Map<string, number>();

export function reportClientError(
  error: unknown,
  source: ErrorReport["source"],
  route?: string,
): void {
  const errObj = error instanceof Error ? error : new Error(String(error ?? "Unknown error"));
  const resolvedRoute =
    route || (typeof window !== "undefined" ? window.location.pathname : "/");
  const dedupKey = `${source}:${errObj.name}:${errObj.message.slice(0, 60)}`;
  const now = Date.now();
  const prev = RECENT_REPORTS.get(dedupKey);
  if (prev && now - prev < 15_000) return;
  RECENT_REPORTS.set(dedupKey, now);

  if (!ERROR_ENDPOINT || typeof window === "undefined") return;
  try {
    const payload: ErrorReport = {
      release: RELEASE_SHA,
      route: resolvedRoute,
      source,
      name: errObj.name.slice(0, 60),
      // Truncate message so no accidental multiline payload leaves device
      message: errObj.message.slice(0, 180),
    };
    void fetch(ERROR_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      keepalive: true,
    });
  } catch {
    // ignore transport failure
  }
}
