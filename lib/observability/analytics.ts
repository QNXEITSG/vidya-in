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
const MAX_TELEMETRY_BUFFER = 50;
const telemetryBuffer: TelemetryPayload[] = [];

declare global {
  interface Window {
    __vidyaTelemetry?: TelemetryPayload[];
  }
}

export function getTelemetryBuffer(): readonly TelemetryPayload[] {
  return telemetryBuffer;
}

export function clearTelemetryBuffer(): void {
  telemetryBuffer.length = 0;
  if (typeof window !== "undefined") {
    window.__vidyaTelemetry = [];
  }
}

/**
 * Sends a single anonymized event or Web Vital via sendBeacon/fetch keepalive.
 * Defaults cleanly to a no-op network call when no vendor endpoint is configured,
 * while recording an in-memory bounded buffer & passive CustomEvent for inspection.
 */
export function sendTelemetry(payload: TelemetryPayload): void {
  const safePayload: TelemetryPayload =
    payload.kind === "event"
      ? {
          kind: "event",
          name: payload.name,
          route: payload.route.split("?")[0] || "/",
          ...(payload.app ? { app: payload.app } : {}),
        }
      : {
          kind: "vital",
          name: payload.name,
          value: Math.round(payload.value * 1000) / 1000,
          route: payload.route.split("?")[0] || "/",
        };

  telemetryBuffer.push(safePayload);
  if (telemetryBuffer.length > MAX_TELEMETRY_BUFFER) {
    telemetryBuffer.shift();
  }

  if (typeof window === "undefined") return;

  window.__vidyaTelemetry = telemetryBuffer.slice();
  try {
    window.dispatchEvent(new CustomEvent("vidya:telemetry", { detail: safePayload }));
  } catch {
    // ignore event dispatch edge cases
  }

  if (!TELEMETRY_ENDPOINT) return;
  try {
    const body = JSON.stringify(safePayload);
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
    value,
    route,
  });
}
