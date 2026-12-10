import {
  HEALTH_RETRY_DELAYS_MS,
  HEALTH_TIMEOUT_MS,
} from "./offline-fallback";

export type GiniHealthPayload = {
  status?: string;
  backend?: string;
  model?: string;
  localDocsCount?: number;
};

export type ProbeOutcome =
  | { kind: "connected"; data: GiniHealthPayload }
  | { kind: "offline-fastpath"; data: GiniHealthPayload }
  | { kind: "aborted" }
  | { kind: "unreachable" };

/**
 * Probes the GINI health endpoint with timeout and exponential backoff
 * (`HEALTH_RETRY_DELAYS_MS` = [2000, 4000, 8000] ms).
 */
export async function probeHealthWithBackoff(options: {
  signal: AbortSignal;
  fetchFn?: typeof fetch;
  delayFn?: (ms: number, signal: AbortSignal) => Promise<boolean>;
  onAttempt?: (attempt: number, maxRetries: number) => void;
  onRetryWait?: (retryNumber: number, maxRetries: number, waitMs: number) => void;
}): Promise<ProbeOutcome> {
  const fetchImpl = options.fetchFn ?? fetch;
  const maxRetries = HEALTH_RETRY_DELAYS_MS.length;

  const wait =
    options.delayFn ??
    ((ms: number, signal: AbortSignal) =>
      new Promise<boolean>((resolve) => {
        if (signal.aborted) {
          resolve(false);
          return;
        }
        const timer = setTimeout(() => {
          signal.removeEventListener("abort", onAbort);
          resolve(true);
        }, ms);
        const onAbort = () => {
          clearTimeout(timer);
          resolve(false);
        };
        signal.addEventListener("abort", onAbort, { once: true });
      }));

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    if (options.signal.aborted) return { kind: "aborted" };
    options.onAttempt?.(attempt, maxRetries);

    const timeoutController = new AbortController();
    const timer = setTimeout(() => timeoutController.abort(), HEALTH_TIMEOUT_MS);
    const onParentAbort = () => timeoutController.abort();
    options.signal.addEventListener("abort", onParentAbort, { once: true });

    let unreachable = false;
    try {
      const res = await fetchImpl("/api/chat", {
        cache: "no-store",
        signal: timeoutController.signal,
      });
      if (!res.ok) {
        unreachable = true;
      } else {
        const data = (await res.json().catch(() => null)) as GiniHealthPayload | null;
        if (!data) {
          unreachable = true;
        } else if (data.backend !== "offline-fastpath") {
          return { kind: "connected", data };
        } else {
          return { kind: "offline-fastpath", data };
        }
      }
    } catch {
      unreachable = true;
    } finally {
      clearTimeout(timer);
      options.signal.removeEventListener("abort", onParentAbort);
    }

    if (options.signal.aborted) return { kind: "aborted" };
    if (unreachable && attempt < maxRetries) {
      const waitMs = HEALTH_RETRY_DELAYS_MS[attempt];
      options.onRetryWait?.(attempt + 1, maxRetries, waitMs);
      const ok = await wait(waitMs, options.signal);
      if (!ok || options.signal.aborted) return { kind: "aborted" };
    }
  }

  return { kind: "unreachable" };
}
