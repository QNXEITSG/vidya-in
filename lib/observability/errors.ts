/**
 * Client & server error-tracking adapter (I2 & H2).
 * Captures opaque error names, short summaries, breadcrumbs without content,
 * release SHA, and route. Defaults to no-op transport when unconfigured.
 */

export type ErrorReport = {
  release: string;
  route: string;
  source: "window_error" | "unhandled_rejection" | "boundary" | "api";
  name: string;
  message: string;
  breadcrumbs?: ErrorBreadcrumb[];
};

export type ErrorBreadcrumb = {
  category: "nav" | "action" | "network";
  label: string;
  at: number;
};

const ERROR_ENDPOINT = process.env.NEXT_PUBLIC_ERROR_ENDPOINT?.trim() || "";
const RELEASE_SHA = process.env.NEXT_PUBLIC_BUILD_SHA || "local";

const RECENT_REPORTS = new Map<string, number>();
const BREADCRUMBS: ErrorBreadcrumb[] = [];
const REPORT_LOG: ErrorReport[] = [];
const MAX_BREADCRUMBS = 20;
const MAX_REPORT_LOG = 25;

/**
 * Records a content-free breadcrumb (e.g. route change or opaque button action).
 * Never pass user text, queries, sequences, filenames, or email addresses.
 */
export function recordBreadcrumb(
  category: ErrorBreadcrumb["category"],
  label: string,
): void {
  const safeLabel = label.replace(/[\r\n]/g, " ").slice(0, 64);
  BREADCRUMBS.push({ category, label: safeLabel, at: Date.now() });
  if (BREADCRUMBS.length > MAX_BREADCRUMBS) {
    BREADCRUMBS.shift();
  }
}

export function getErrorBreadcrumbs(): readonly ErrorBreadcrumb[] {
  return BREADCRUMBS;
}

export function getRecentErrorReports(): readonly ErrorReport[] {
  return REPORT_LOG;
}

export function clearErrorTrackingState(): void {
  RECENT_REPORTS.clear();
  BREADCRUMBS.length = 0;
  REPORT_LOG.length = 0;
}

export function reportClientError(
  error: unknown,
  source: ErrorReport["source"],
  route?: string,
): ErrorReport | null {
  const errObj = error instanceof Error ? error : new Error(String(error ?? "Unknown error"));
  const resolvedRoute =
    (route || (typeof window !== "undefined" ? window.location.pathname : "/")).split("?")[0] ||
    "/";
  const dedupKey = `${source}:${errObj.name}:${errObj.message.slice(0, 60)}`;
  const now = Date.now();
  const prev = RECENT_REPORTS.get(dedupKey);
  if (prev && now - prev < 15_000) return null;
  RECENT_REPORTS.set(dedupKey, now);

  const payload: ErrorReport = {
    release: RELEASE_SHA,
    route: resolvedRoute,
    source,
    name: errObj.name.slice(0, 60),
    // Truncate message so no accidental multiline payload leaves device
    message: errObj.message.replace(/[\r\n]/g, " ").slice(0, 180),
    breadcrumbs: BREADCRUMBS.slice(-10),
  };

  REPORT_LOG.push(payload);
  if (REPORT_LOG.length > MAX_REPORT_LOG) {
    REPORT_LOG.shift();
  }

  if (!ERROR_ENDPOINT || typeof window === "undefined") return payload;
  try {
    void fetch(ERROR_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      keepalive: true,
    });
  } catch {
    // ignore transport failure
  }
  return payload;
}
