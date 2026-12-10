import { describe, expect, it, vi } from "vitest";
import { HEALTH_RETRY_DELAYS_MS, HEALTH_TIMEOUT_MS } from "./offline-fallback";
import { probeHealthWithBackoff } from "./health";

describe("probeHealthWithBackoff", () => {
  it("uses an 8s timeout and 2s -> 4s -> 8s backoff schedule before reporting unreachable", async () => {
    expect(HEALTH_TIMEOUT_MS).toBe(8_000);
    expect([...HEALTH_RETRY_DELAYS_MS]).toEqual([2_000, 4_000, 8_000]);

    const waited: number[] = [];
    let calls = 0;
    const ctrl = new AbortController();

    const outcome = await probeHealthWithBackoff({
      signal: ctrl.signal,
      fetchFn: async () => {
        calls++;
        return new Response(null, { status: 503 });
      },
      delayFn: async (ms) => {
        waited.push(ms);
        return true;
      },
    });

    expect(calls).toBe(4);
    expect(waited).toEqual([2_000, 4_000, 8_000]);
    expect(outcome).toEqual({ kind: "unreachable" });
  });

  it("stops retrying immediately once the health endpoint becomes reachable", async () => {
    let calls = 0;
    const waited: number[] = [];
    const ctrl = new AbortController();

    const outcome = await probeHealthWithBackoff({
      signal: ctrl.signal,
      fetchFn: async () => {
        calls++;
        if (calls < 2) {
          return new Response("not-json", { status: 200 });
        }
        return new Response(
          JSON.stringify({ status: "healthy", backend: "gini-server", model: "anna-1" }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      },
      delayFn: async (ms) => {
        waited.push(ms);
        return true;
      },
    });

    expect(calls).toBe(2);
    expect(waited).toEqual([2_000]);
    expect(outcome).toEqual({
      kind: "connected",
      data: { status: "healthy", backend: "gini-server", model: "anna-1" },
    });
  });

  it("returns offline-fastpath when hosted endpoint reports degraded fastpath", async () => {
    const ctrl = new AbortController();
    const outcome = await probeHealthWithBackoff({
      signal: ctrl.signal,
      fetchFn: async () =>
        new Response(
          JSON.stringify({ status: "degraded", backend: "offline-fastpath" }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
    });

    expect(outcome).toEqual({
      kind: "offline-fastpath",
      data: { status: "degraded", backend: "offline-fastpath" },
    });
  });

  it("aborts cleanly using the default backoff delay scheduler", async () => {
    vi.useFakeTimers();
    try {
      const ctrl = new AbortController();
      const promise = probeHealthWithBackoff({
        signal: ctrl.signal,
        fetchFn: async () => {
          throw new Error("network down");
        },
      });
      await vi.advanceTimersByTimeAsync(10);
      ctrl.abort();
      const outcome = await promise;
      expect(outcome).toEqual({ kind: "aborted" });
    } finally {
      vi.useRealTimers();
    }
  });
});
