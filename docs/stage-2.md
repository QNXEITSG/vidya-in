# VIDYA Frontend — Stage 2 Release Report (Full Production Readiness)

Branch: `stage-2` (branched from `stage-1` at `37a2e12` because Stage 1 PR #13 is still open/unmerged into `main`)
Target preview/production domain: `https://vidyainc.vercel.app` (`SITE_URL` env-configurable)

---

## Preconditions Audit

### 1. Stage 1 Artifacts Verified
- Stage 1 PR (`#13`, `stage-1` → `main`) is `OPEN` (`mergedAt: null`). Created `stage-2` from `stage-1` as instructed.
- Verified `docs/stage-1.md`, `docs/inventory.md`, and `docs/baseline.md`.

### 2. Grep for `TODO`, `FIXME`, and Placeholder Strings
- `app/api/contact/route.ts:13,94` — `TODO (Stage 1 OPEN QUESTION)` for `CONTACT_WEBHOOK_URL` / email relay and destination inbox.
- `app/privacy/page.tsx:16` — `TODO (Stage 1 OPEN QUESTION)` for final server-log & contact inbox retention window.
- `app/lab/page.tsx:17` — `TODO (Stage 1 OPEN QUESTION)` to verify `d:\vidya\gini` backend capabilities (`Decision Making`, `Execution`, `Verification`, `Learning`, `Attention`).
- `.env.example:10-11` — placeholder values (`your_groq_api_key_here`, `your_model_name_here`) cleaned in Task J4.
- HTML input `placeholder=` attributes reviewed for accessibility (`D5`: explicit visible `<label>` or `aria-label` added on every input so none rely on placeholder-only labeling).

### 3. Open Questions Carried Forward & Defaults Applied

| Topic | Safe Default Applied in Stage 2 | Decision Needed from Owner (`OPEN QUESTIONS`) |
|---|---|---|
| Contact delivery inbox | `/api/contact` validates, honeypots, rate-limits (`5/min`), logs zero PII, forwards to `CONTACT_WEBHOOK_URL` when set; no email address in HTML | Confirm branded contact inbox & delivery transport (`CONTACT_WEBHOOK_URL` / Resend / Formspree) |
| Data retention schedule | Client storage remains on-device until deleted; app code stores no persistent server DB; privacy policy states transient runtime handling honestly | Confirm exact server-log, Jam memory, and contact inbox retention duration |
| Analytics & error tracking | Built thin cookieless telemetry adapters (`lib/observability/*`) with **no-op defaults** logging zero PII (`NEXT_PUBLIC_ANALYTICS_ENDPOINT` / `NEXT_PUBLIC_ERROR_ENDPOINT` optional) | Choose privacy-friendly analytics & error-tracking vendor (if desired beyond no-op) |
| Lab `Planned` AI capabilities | Kept `Decision Making`, `Execution`, automated `Verification`, automated `Learning`, and `Attention` as `Planned` in `data/capabilities.ts` | Confirm whether private `d:\vidya\gini` server implements any of these beyond current frontend APIs |
| Contact bot protection | Server-side origin allowlist, hidden honeypot, and per-IP rate limiting (no intrusive CAPTCHA or third-party scripts) | Confirm whether Cloudflare Turnstile or hCaptcha is desired on `/contact` |
| Sangeet audio licensing | Transparent notice in Sangeet UI and `docs/privacy-audit.md` stating streams load via YouTube IFrame API / YouTube Music search | Review copyright/public-streaming licensing terms for public Sangeet usage |
| Open-source `LICENSE` | Kept repo `"private": true` with `CONTRIBUTING.md`, `SECURITY.md`, and `THIRD_PARTY_NOTICES.md`; no unapproved OSI license imposed | Confirm target software license (`MIT`, `Apache-2.0`, proprietary, etc.) |
| Custom domain (`vidyainc.vercel.app`) | Driven by `SITE_URL` / `NEXT_PUBLIC_SITE_URL` across canonicals, `sitemap.xml`, OG tags, JSON-LD, and redirects | Confirm whether a custom apex domain will replace `vidyainc.vercel.app` |

---

## Justified Token Exceptions (A1)
- `TYPE.IN` interactive paper swatches & inks (`lib/type-in/theme.ts`) and `VIDYA × SPACE` Three.js star/planet/accetion shaders (`components/cosmos/*`) retain physical pigment/astronomical RGB values where exact physical appearance or WebGL shader uniforms require literal colors rather than UI theme surfaces.
