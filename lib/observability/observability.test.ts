import { describe, expect, it, beforeEach } from "vitest";
import {
  clearTelemetryBuffer,
  getTelemetryBuffer,
  trackEvent,
  trackWebVital,
} from "./analytics";
import {
  clearErrorTrackingState,
  getErrorBreadcrumbs,
  getRecentErrorReports,
  recordBreadcrumb,
  reportClientError,
} from "./errors";

describe("observability analytics adapter", () => {
  beforeEach(() => {
    clearTelemetryBuffer();
  });

  it("records allowed analytics events and strips query strings from routes", () => {
    trackEvent("page_view", "/calculator?foo=secret");
    trackEvent("app_open", "/gini?prompt=ignore-me", "gini");
    trackEvent("export", "/type-in", "type-in");
    trackEvent("jam_created", "/sangeet?jam=123456", "sangeet");
    trackEvent("plan_created", "/planner", "planner");
    trackEvent("error_shown", "/bio-forge", "bio-forge");

    const log = getTelemetryBuffer();
    expect(log).toHaveLength(6);
    expect(log[0]).toEqual({ kind: "event", name: "page_view", route: "/calculator" });
    expect(log[1]).toEqual({ kind: "event", name: "app_open", route: "/gini", app: "gini" });
    expect(log[3]).toEqual({
      kind: "event",
      name: "jam_created",
      route: "/sangeet",
      app: "sangeet",
    });
  });

  it("records rounded Web Vitals metrics cleanly", () => {
    trackWebVital("LCP", 1423.45678, "/?ref=test");
    trackWebVital("CLS", 0.01234, "/gini");
    trackWebVital("INP", 48.1, "/type-in");

    const log = getTelemetryBuffer();
    expect(log).toEqual([
      { kind: "vital", name: "LCP", value: 1423.457, route: "/" },
      { kind: "vital", name: "CLS", value: 0.012, route: "/gini" },
      { kind: "vital", name: "INP", value: 48.1, route: "/type-in" },
    ]);
  });
});

describe("observability error adapter", () => {
  beforeEach(() => {
    clearErrorTrackingState();
  });

  it("records content-free breadcrumbs, sanitizes newlines, and deduplicates repeat errors", () => {
    recordBreadcrumb("nav", "/type-in");
    recordBreadcrumb("action", "clicked_export\nnewline");
    expect(getErrorBreadcrumbs()).toHaveLength(2);
    expect(getErrorBreadcrumbs()[1]?.label).toBe("clicked_export newline");

    const first = reportClientError(
      new TypeError("Cannot read property\nsensitive"),
      "window_error",
      "/type-in?secret=1",
    );
    const secondDuplicate = reportClientError(
      new TypeError("Cannot read property\nsensitive"),
      "window_error",
      "/type-in?secret=1",
    );

    expect(first).not.toBeNull();
    expect(first?.route).toBe("/type-in");
    expect(first?.name).toBe("TypeError");
    expect(first?.message).toBe("Cannot read property sensitive");
    expect(secondDuplicate).toBeNull();
    expect(getRecentErrorReports()).toHaveLength(1);
  });
});
