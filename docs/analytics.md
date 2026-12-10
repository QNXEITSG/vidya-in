# VIDYA Analytics & Observability Policy

**Last updated:** 2026-12-10  
**Scope:** VIDYA Web Application (`vidyainc.vercel.app`)

## 1. Cookieless Privacy-First Design (I1)

VIDYA sets **no analytics cookies**, stores **no cross-session tracking identifiers**, and transmits **zero user content**.  
The adapter in [`lib/observability/analytics.ts`](../lib/observability/analytics.ts) operates as a **strict no-op network default** unless `NEXT_PUBLIC_ANALYTICS_ENDPOINT` is explicitly configured in the environment.

### Allowed Event Taxonomy

Only six coarse event names are permitted by TypeScript union `AllowedAnalyticsEvent`:

| Event | Trigger | Route | Optional App Field | Content Logged |
| --- | --- | --- | --- | --- |
| `page_view` | Route mount / client navigation | Strip query string | — | None |
| `app_open` | Navigating to an interactive app route | App route | `gini`, `type-in`, `sangeet`, `bio-forge`, `planner`, `calculator`, `space`, `lab` | None |
| `export` | User downloads/shares a TYPE.IN card, BIO FORGE sequence, or PLANNER file | App route | `type-in`, `bio-forge`, `planner` | None (never filenames or text) |
| `jam_created` | Host starts a Sangeet Jam room | `/sangeet` | `sangeet` | None (never room code or track title) |
| `plan_created` | User creates a milestone plan in PLANNER | `/planner` | `planner` | None (never goal text or dates) |
| `error_shown` | Validation/network/execution error UI shown | App route | App slug | None |

> **Forbidden fields:** message text, chat prompts, memory notes, TYPE.IN notes, DNA/RNA/protein sequences, uploaded images, Jam room codes, user names, IP addresses, cookies, or localStorage tokens are **never** attached to telemetry payloads.

## 2. Real-User Web Vitals (I3)

[`components/WebVitalsReporter.tsx`](../components/WebVitalsReporter.tsx) observes standard browser `PerformanceObserver` entries on the client without loading external SDK scripts:

- `LCP` (`largest-contentful-paint`)
- `CLS` (`layout-shift`, ignoring entries with `hadRecentInput`)
- `INP` (`event` max duration)

Vitals flush cleanly on `visibilitychange` (`hidden`) and unmount using `navigator.sendBeacon` (or `fetch` with `keepalive: true`) only when `NEXT_PUBLIC_ANALYTICS_ENDPOINT` is set.

## 3. Error Tracking & Alert Thresholds (I2)

[`lib/observability/errors.ts`](../lib/observability/errors.ts) captures runtime `window.error`, `unhandledrejection`, React route boundaries (`app/error.tsx`), and severe client/API failures.

- **Release tagging:** Every error payload tags `release: process.env.NEXT_PUBLIC_BUILD_SHA` and the normalized `route`.
- **Source maps:** `productionBrowserSourceMaps` is disabled (`false`) in `next.config.mjs` so source maps are never served publicly; during CI releases against a chosen error vendor, `.next` server/client maps should be uploaded out-of-band during build and deleted from public static output.
- **Content-free breadcrumbs:** Only opaque navigation paths (`nav`), high-level action categories (`action`), and status summaries (`network`) up to 20 entries are kept; single-line messages are truncated at 180 chars and deduplicated over 15 seconds.
- **Recommended alert thresholds (when wired to a vendor):**
  - **Critical page:** > 5% of `/api/contact` or `/api/health` requests returning `5xx` over 5 minutes, or > 10 unique `boundary` crashes in 15 minutes.
  - **Warning:** > 20 client `window_error` events per hour on any single release SHA, or mobile 75th-percentile `LCP > 2500 ms` / `CLS > 0.1`.

## 4. Health Endpoint (I4)

`GET /api/health` returns `200 OK` with `Cache-Control: no-store`, app version (`1.0.0`), active release commit SHA, timestamp, and non-blocking GINI backend probe status (`healthy` | `degraded` | `offline`). Checked by [`scripts/smoke.mjs`](../scripts/smoke.mjs) after every preview/production deploy.

## 5. Open Question (Pending Owner Decision)

- **Analytics & Error-Tracking Vendor:** Currently defaulted to zero-PII no-op transport adapters (`NEXT_PUBLIC_ANALYTICS_ENDPOINT` / `NEXT_PUBLIC_ERROR_ENDPOINT` unset). Recommend confirming a privacy-focused provider (e.g., Plausible / Umami / PostHog EU cookieless + Sentry with PII scrubbing & out-of-band source-map upload) before enabling telemetry collection in production.
