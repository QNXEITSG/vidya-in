/**
 * Privacy-friendly, cookieless analytics adapter (I1 & I3).
 * Emits ONLY allowed coarse event names and opaque non-PII metrics.
 * Never logs message text, notes, sequences, images, emails, or user IDs.
 */

export type AllowedAnalyticsEvent =
  | "page_view"
  | "app_open"
  | "export"
  | "jam_created"
  | "plan_created"
  | "error_shown";

export type WebVitalName = "LCP" | "CLS" | "INP";

export type TelemetryPayload =
  | { kind: "event"; name: AllowedAnalyticsEvent; route: string; app?: string }
  | { kind: "vital"; name: WebVitalName; value: number; route: string };

const TELEMETRY_ENDPOINT = process.env.NEXT_PUBLIC_ANALYTICS_ENDPOINT?.trim() || "";

/**
 * Sends a single anonymized event or Web Vital via sendBeacon/fetch keepalive.
 * Defaults cleanly to a no-op when no vendor endpoint is configured.
 */
export function sendTelemetry(payload: TelemetryPayload): void {
  if (typeof window === "undefined" || !TELEMETRY_ENDPOINT) return;
  try {
    const body = JSON.stringify(payload);
    if (typeof navigator.sendBeacon === "function") {
      navigator.sendBeacon(TELEMETRY_ENDPOINT, body);
    } else {
      void fetch(TELEMETRY_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        keepalive: true,
      });
    }
  } catch {
    // telemetry never blocks UX
  }
}

export function trackEvent(
  name: AllowedAnalyticsEvent,
  route: string,
  app?: string,
): void {
  sendTelemetry({ kind: "event", name, route, app });
}

export function trackWebVital(name: WebVitalName, value: number, route: string): void {
  sendTelemetry({
    kind: "vital",
    name,
    value: Math.round(value * 1000) / 1000,
    route,
  });
}
