# VIDYA Frontend — Stage 1 Release Report (Launch Blockers)

Branch: `stage-1` (branched from `main` at `5188ec8`)
Target URL: `https://vidyainc.vercel.app` · Repo: `Vidya-Inc/vidya-in`

---

## 1. What Changed by Task

- **Task 0 — Discovery (`c48757e`)**
  - Audited stack, environment variables, GINI local health/chat endpoints, storage keys, device permissions, third-party APIs, and baseline audit scores.
  - Added: `docs/inventory.md`, `docs/baseline.md`.
- **Task 1 — Share Metadata & Brand Icons (`e02c913`)**
  - Built shared metadata builder `lib/metadata.ts` (`SITE_URL`, unique `<title>` under 60 chars, description under 160 chars, canonical URL, `en_IN`, `VIDYA`, Open Graph `1200x630` image + alt text, `twitter:card="summary_large_image"`), `viewport.themeColor` for light (`#FAFAF8`) and dark (`#141412`), `app/manifest.ts`, `app/robots.ts`, `app/sitemap.ts`, `public/favicon.ico`, `public/icon.svg`, `public/apple-touch-icon.png` (`180x180`), `public/icon-192.png`, `public/icon-512.png`, and 17 route OG preview PNGs (`public/og/*.png`, all 40.5–59.8 KB).
  - Updated: `app/layout.tsx`, `app/page.tsx`, `app/gini/page.tsx`, `app/space/page.tsx`, `app/lab/page.tsx`, `app/type-in/page.tsx`, `app/sangeet/page.tsx`, `app/bio-forge/page.tsx`, `app/planner/page.tsx`, `app/calculator/page.tsx`, `app/projects/{type-in,sangeet,bio-forge,planner,calculator}/page.tsx`.
- **Task 2 — GINI Resilience (`0563544`)**
  - Implemented explicit `connecting` / `online` / `offline` / `degraded` states with icon + text pill (never stuck on `Connecting…`), 8s health check timeout + 3 retries with backoff (`2s`, `4s`, `8s`), `window` online/offline listeners + manual Retry button.
  - Added offline banner explaining local `anna-1` setup (`http://127.0.0.1:8000`) and what still works in-browser; disabled Memory and Docs buttons offline with a one-line explanation; added local scripted + exact arithmetic fallback (`lib/gini/offline-fallback.ts`) labeled `"Offline answer"`; added typing indicator, Stop button (`AbortController`), 30s request timeout preserving user input with Retry, sanitized text rendering (zero `innerHTML`), and `"Delete my data"` confirmation control.
  - Added/Updated: `lib/gini/offline-fallback.ts`, `lib/gini/offline-fallback.test.ts`, `components/GiniChat.tsx`.
- **Task 3 — Trust Pages, Contact & Footer (`4716edf`)**
  - Added plain-language dated/versioned `Version 1.0 · Effective December 9, 2026` policies grounded in real codebase storage, camera OCR (`tesseract.js`), TYPE.IN Web Audio, and Sangeet Jam room behavior: `app/privacy/page.tsx`, `app/terms/page.tsx`, `components/DeleteGiniDataButton.tsx`.
  - Added `/contact` with validated fields, hidden honeypot field, origin + rate limiting (`5 req/min`), loading/success/error states, and zero exposed email addresses: `lib/contact-validation.ts`, `lib/contact-validation.test.ts`, `app/api/contact/route.ts`, `components/ContactForm.tsx`, `app/contact/page.tsx`.
  - Updated `components/Footer.tsx`: removed personal Gmail link (`mailto:anmolsrivastav93@gmail.com`), kept GitHub and Instagram, added Legal (`Privacy`, `Terms`) and `Contact` links.
- **Task 4 — Errors, Offline Notice & Asset Fallbacks (`363bf19`)**
  - Added branded 404 (`app/not-found.tsx`), route error boundary (`app/error.tsx`), root error boundary (`app/global-error.tsx`), and global browser offline notice (`components/OfflineBanner.tsx` mounted in `app/layout.tsx`).
  - Added `components/SafeImage.tsx` fallback wrappers across all 7 Sangeet `<img>` instances (`components/echofy/EchofyApp.tsx`, `components/echofy/EchofyMiniPlayer.tsx`), `onError` handler on `components/calculator/CameraCapture.tsx`, and YouTube IFrame script `onerror` feedback in `components/echofy/EchofyPlayerProvider.tsx` (also eliminating all 7 pre-existing `@next/next/no-img-element` lint warnings).
- **Task 5 — Minimum Shell Fixes & Lab Honesty (`1087aaf`)**
  - Added first-focusable Skip-to-content link and `#main-content` landmark target in `app/layout.tsx`.
  - Updated `components/ThemeToggle.tsx` with accessible name (`"Toggle color theme"`) and `aria-pressed` alongside pre-paint theme initialization.
  - Hardened `components/SideNav.tsx` with `Enter`/`Space`/`Escape` keyboard controls, outside-click dismissal, focus restoration, and `aria-expanded` on both the menu trigger and the collapsible Apps section.
  - Updated `app/lab/page.tsx` to frame unverified claims as design goals and added the keyboard-accessible `"Ships today vs Roadmap"` table across all 12 capabilities.

---

## 2. Before vs After Metrics (Mobile Lighthouse & `axe-core`)

Measured against production `next start` (Edge headless, `--form-factor=mobile`, `390x844`).

### Mobile Lighthouse Scores

| Route | Baseline Perf / A11y / BP / SEO | After Perf / A11y / BP / SEO | Baseline LCP / CLS / TBT / JS (KB) | After LCP / CLS / TBT / JS (KB) |
|---|---:|---:|---|---|
| `/` | 68 / 96 / 96 / **91** | 69 / 96 / 96 / **100** | 1.6 s / 0 / 3,790 ms / 1856.4 KB | 1.6 s / 0 / 4,370 ms / 1866.5 KB |
| `/gini` | 66 / 100 / 92 / **100** | 67 / 100 / 96 / **100** | 2.8 s / 0.001 / 3,570 ms / 1856.3 KB | 2.8 s / 0 / 2,620 ms / 1869.6 KB |
| `/calculator` | 36 / 100 / 96 / **100** | 46 / 100 / 96 / **100** | 9.8 s / 0 / 10,420 ms / 1605.6 KB | 6.7 s / 0 / 8,270 ms / 1866.5 KB |
| `/type-in` | 65 / 91 / 96 / **100** | 68 / 92 / 96 / **100** | 2.9 s / 0 / 13,040 ms / 1856.5 KB | 2.9 s / 0 / 2,010 ms / 1866.5 KB |
| `/space` | 68 / 100 / 96 / **100** | 69 / 100 / 96 / **100** | 1.4 s / 0 / 5,890 ms / 1620.3 KB | 1.4 s / 0 / 4,800 ms / 1878.1 KB |
| `/lab` | 47 / 98 / 96 / **100** | 50 / 100 / 96 / **100** | 6.4 s / 0 / 5,230 ms / 1834.2 KB | 5.7 s / 0 / 2,500 ms / 1866.5 KB |

Zero category scores dropped below baseline; SEO reached **100** across all 6 routes (aided by `app/robots.ts`).

### `axe-core` Node Violation Counts by Severity (Mobile `390x844`)

| Route | Baseline (C / S / M / m) | After (C / S / M / m) | Remaining Pre-Existing Notes (Stage 2 Scope) |
|---|---|---|---|
| `/` | 0 / 6 / 0 / 0 (6) | 0 / 6 / 0 / 0 (6) | Contrast on app feature selector sub-labels in `AppsFeatureShowcase` |
| `/gini` | 0 / 0 / 1 / 0 (1) | **0 / 0 / 0 / 0 (0)** | Resolved (`<h1>` heading added) |
| `/calculator` | 0 / 0 / 1 / 0 (1) | 0 / 0 / 1 / 0 (1) | Pre-existing `page-has-heading-one` inside `CalculatorApp` |
| `/type-in` | 0 / 2 / 0 / 0 (2) | 0 / 2 / 0 / 0 (2) | Pre-existing `aria-hidden-focus` & contrast inside `TypeInApp` |
| `/space` | 0 / 0 / 0 / 0 (0) | **0 / 0 / 0 / 0 (0)** | Clean |
| `/lab` | 0 / 0 / 1 / 0 (1) | **0 / 0 / 0 / 0 (0)** | Resolved (Footer column `<p>` + keyboard-focusable table wrapper) |

*(Legend: C = Critical, S = Serious, M = Moderate, m = Minor)*

---

## 3. Exit Check Evidence

- [x] **Every route has unique title, description, canonical, OG and Twitter tags and a working preview image** — Verified by building and extracting `<head>` tags from `.next/server/app/*.html` across all 17 indexable routes (`<title>` 20–48 chars `< 60`, descriptions 113–151 chars `< 160`, unique `og:*`, `twitter:card="summary_large_image"`, and existing `public/og/*.png` assets 40.5–59.8 KB each).
- [ ] **Share previews checked in a link debugger** — Not executed against third-party social debuggers on the public URL yet (see `MANUAL CHECKS` below).
- [x] **GINI correct with backend stopped, slow and healthy; never stuck on Connecting** — Verified in Playwright against `next start`: real healthy local `:8000` (`"Online · anna-1"`), simulated degraded (`"Degraded"`), mocked stopped 503 triggering 4 health calls (`2s, 4s, 8s` retry backoff -> `"Offline"`), offline banner + disabled Memory/Docs + `"517"` offline arithmetic + `"Delete my data"` confirmation, Stop button aborting slow send, and failed send preserving prompt text + Retry recovering.
- [x] **`/privacy`, `/terms`, `/contact`, 404, error boundary and offline notice work and are linked** — Verified via `next build` + Playwright E2E: `/contact` validates invalid fields and submits valid POST to `/api/contact`, `/missing-stage1-route` returns HTTP `404` with branded recovery links, offline event renders `OfflineBanner`, and Footer links `/privacy`, `/terms`, and `/contact`. `app/error.tsx` and `app/global-error.tsx` compiled cleanly in build.
- [x] **No personal Gmail in the HTML; no secrets in the bundle** — Verified by recursive scan of `app/`, `components/`, `lib/`, `context/` plus Playwright HTML source checks on `/`, `/privacy`, `/terms`, `/contact`, `/lab` returning zero matches for personal Gmail, and zero `NEXT_PUBLIC_*` secret keys.
- [x] **Skip link, theme toggle and Apps menu work by keyboard** — Verified in Playwright desktop (`1280x800`): first `Tab` focuses `"Skip to content"`, `Enter` and `Space` toggle navigation & Apps `aria-expanded` (`false`/`true`), `Escape` and outside-click close the drawer, `ThemeToggle` exposes `"Toggle color theme"` + `aria-pressed` (`false` -> `true`) and persists dark theme before first paint on reload.
- [x] **Install, build, lint and type-check pass with no new warnings** — Verified after final Task 5 commit: `tsc --noEmit` exit 0, `vitest run` `8/8` files (`89/89` tests passed), `npm run lint` `✔ No ESLint warnings or errors`, `npm run build` exit 0 (26 static/API routes).
- [x] **Lighthouse SEO is 100 on every route and no category dropped versus baseline** — Verified by post-fix mobile Lighthouse across `/`, `/gini`, `/calculator`, `/type-in`, `/space`, `/lab` (`SEO = 100` on all 6; all other categories equal or higher than baseline).

---

## 4. MANUAL CHECKS

1. **Real-device GINI offline state:** Open `/gini` on a phone over mobile data or incognito with no local GINI server, verify the `Offline` pill, offline banner readability on small screens, disabled Memory/Docs buttons, and starter prompt `"Offline answer"` cards.
2. **External share previews (link debuggers):** After merging/deploying to `https://vidyainc.vercel.app`, paste `/`, `/gini`, `/type-in`, `/sangeet`, `/space`, and `/lab` into WhatsApp, LinkedIn Post Inspector, X Card Validator, and Facebook Sharing Debugger to confirm external crawlers fetch `/og/*.png` cleanly.
3. **Contact form end-to-end delivery:** Configure `CONTACT_WEBHOOK_URL` in Vercel environment variables, submit a real message on `https://vidyainc.vercel.app/contact`, and confirm receipt at the destination inbox/webhook.
4. **Camera permission text & OCR on mobile:** Open `/calculator` camera OCR on Android Chrome and iOS Safari to verify native permission prompts and denial fallback copy read clearly and `onError` handles corrupted camera grabs cleanly.

---

## 5. OPEN QUESTIONS

1. **Branded contact inbox & delivery transport (`TODO` in `app/api/contact/route.ts`):** Without `CONTACT_WEBHOOK_URL` set, `/api/contact` logs metadata cleanly to server logs without exposing an email address in HTML. What branded email address / webhook provider (e.g., Resend, Formspree, or Vercel webhook endpoint) should `/api/contact` deliver to?
2. **Server retention schedule (`TODO` in `app/privacy/page.tsx`):** What exact retention duration should be stated for Vercel request logs, contact submissions, and any optional self-hosted GINI backend databases?
3. **Privacy-friendly analytics:** Should VIDYA remain completely analytics-free, or add a privacy-preserving option (e.g., Vercel Web Analytics / Plausible) in Stage 2 (and update `/privacy` accordingly)?
4. **Lab `Planned` AI capabilities (`TODO` in `app/lab/page.tsx`):** `Decision Making`, `Execution`, automated `Verification`, automated `Learning`, and `Attention` cannot be confirmed in this frontend/API codebase and are marked `Planned`. Confirm whether the separate `d:\vidya\gini` backend ships any of these modules today or keep them `Planned`.

---

## 6. Risks Noticed for Stage 2

- **Heavy client bundles & mobile TBT/LCP on `/calculator` and `/space`:** `/calculator` (`446 kB` First Load JS, `6.7 s` LCP, `8,270 ms` TBT) and `/space` (`385 kB`, `4,800 ms` TBT) should be code-split / lazy-loaded further in Stage 2.
- **Pre-existing accessibility & contrast debt (`axe-core`):** `/` hero/showcase category pills (`6` serious contrast nodes), `/type-in` (`2` serious contrast + `aria-hidden-focus` nodes), and `/calculator` missing `<h1>` should be resolved in Stage 2 page-by-page polish.
- **In-memory serverless state (`lib/echofy/jam-store.ts`, `lib/api-guard.ts`):** Start a Jam rooms (`__vidyaEchofyJams`) and API rate limits live in per-instance memory and reset across serverless cold starts or multiple warm lambdas; production scale needs shared Redis/KV.
- **External dependencies in Sangeet:** `/api/echofy/*` relies on YouTube Music's unofficial `WEB_REMIX` InnerTube endpoint and external YouTube IFrame script, which may break if upstream formats change or in restricted networks.

---

## 7. Task 1 Appendix — Final Rendered `<head>` Tags by Route

#### Route `/` (title: 43 chars, description: 151 chars)

```html
<title>VIDYA — Independent Software &amp; Local AI</title>
<meta name="theme-color" media="(prefers-color-scheme: light)" content="#FAFAF8"/>
<meta name="theme-color" media="(prefers-color-scheme: dark)" content="#141412"/>
<meta name="description" content="Built in India. An independent software suite spanning GINI local AI, TYPE.IN writing studio, Sangeet music rooms, biology, planning, math &amp; space."/>
<link rel="manifest" href="/manifest.webmanifest" crossorigin="use-credentials"/>
<link rel="canonical" href="https://vidyainc.vercel.app"/>
<meta property="og:title" content="VIDYA — Independent Software &amp; Local AI"/>
<meta property="og:description" content="Built in India. An independent software suite spanning GINI local AI, TYPE.IN writing studio, Sangeet music rooms, biology, planning, math &amp; space."/>
<meta property="og:url" content="https://vidyainc.vercel.app"/>
<meta property="og:site_name" content="VIDYA"/>
<meta property="og:locale" content="en_IN"/>
<meta property="og:image" content="https://vidyainc.vercel.app/og/home.png"/>
<meta property="og:image:width" content="1200"/>
<meta property="og:image:height" content="630"/>
<meta property="og:image:alt" content="VIDYA — Everything begins with knowledge, architectural preview card"/>
<meta property="og:type" content="website"/>
<meta name="twitter:card" content="summary_large_image"/>
<meta name="twitter:title" content="VIDYA — Independent Software &amp; Local AI"/>
<meta name="twitter:description" content="Built in India. An independent software suite spanning GINI local AI, TYPE.IN writing studio, Sangeet music rooms, biology, planning, math &amp; space."/>
<meta name="twitter:image" content="https://vidyainc.vercel.app/og/home.png"/>
<meta name="twitter:image:alt" content="VIDYA — Everything begins with knowledge, architectural preview card"/>
<link rel="icon" href="/favicon.ico" sizes="any"/>
<link rel="icon" href="/icon.svg" type="image/svg+xml"/>
<link rel="apple-touch-icon" href="/apple-touch-icon.png" sizes="180x180" type="image/png"/>
```

#### Route `/gini` (title: 33 chars, description: 136 chars)

```html
<title>GINI — Local AI Assistant | VIDYA</title>
<meta name="theme-color" media="(prefers-color-scheme: light)" content="#FAFAF8"/>
<meta name="theme-color" media="(prefers-color-scheme: dark)" content="#141412"/>
<meta name="description" content="Ask GINI anything with local memory, document search, and offline exact arithmetic. Runs locally or falls back gracefully without setup."/>
<link rel="manifest" href="/manifest.webmanifest" crossorigin="use-credentials"/>
<link rel="canonical" href="https://vidyainc.vercel.app/gini"/>
<meta property="og:title" content="GINI — Local AI Assistant | VIDYA"/>
<meta property="og:description" content="Ask GINI anything with local memory, document search, and offline exact arithmetic. Runs locally or falls back gracefully without setup."/>
<meta property="og:url" content="https://vidyainc.vercel.app/gini"/>
<meta property="og:site_name" content="VIDYA"/>
<meta property="og:locale" content="en_IN"/>
<meta property="og:image" content="https://vidyainc.vercel.app/og/gini.png"/>
<meta property="og:image:width" content="1200"/>
<meta property="og:image:height" content="630"/>
<meta property="og:image:alt" content="GINI — VIDYA local AI assistant preview"/>
<meta property="og:type" content="website"/>
<meta name="twitter:card" content="summary_large_image"/>
<meta name="twitter:title" content="GINI — Local AI Assistant | VIDYA"/>
<meta name="twitter:description" content="Ask GINI anything with local memory, document search, and offline exact arithmetic. Runs locally or falls back gracefully without setup."/>
<meta name="twitter:image" content="https://vidyainc.vercel.app/og/gini.png"/>
<meta name="twitter:image:alt" content="GINI — VIDYA local AI assistant preview"/>
<link rel="icon" href="/favicon.ico" sizes="any"/>
<link rel="icon" href="/icon.svg" type="image/svg+xml"/>
<link rel="apple-touch-icon" href="/apple-touch-icon.png" sizes="180x180" type="image/png"/>
```

#### Route `/space` (title: 42 chars, description: 128 chars)

```html
<title>VIDYA × SPACE — Interactive Cosmos Journey</title>
<meta name="theme-color" media="(prefers-color-scheme: light)" content="#FAFAF8"/>
<meta name="theme-color" media="(prefers-color-scheme: dark)" content="#141412"/>
<meta name="description" content="Travel from the Solar System through black holes, galaxies, and NASA/ISRO space missions in an interactive 3D cosmos experience."/>
<link rel="manifest" href="/manifest.webmanifest" crossorigin="use-credentials"/>
<link rel="canonical" href="https://vidyainc.vercel.app/space"/>
<meta property="og:title" content="VIDYA × SPACE — Interactive Cosmos Journey"/>
<meta property="og:description" content="Travel from the Solar System through black holes, galaxies, and NASA/ISRO space missions in an interactive 3D cosmos experience."/>
<meta property="og:url" content="https://vidyainc.vercel.app/space"/>
<meta property="og:site_name" content="VIDYA"/>
<meta property="og:locale" content="en_IN"/>
<meta property="og:image" content="https://vidyainc.vercel.app/og/space.png"/>
<meta property="og:image:width" content="1200"/>
<meta property="og:image:height" content="630"/>
<meta property="og:image:alt" content="VIDYA × SPACE interactive 3D cosmos journey preview"/>
<meta property="og:type" content="website"/>
<meta name="twitter:card" content="summary_large_image"/>
<meta name="twitter:title" content="VIDYA × SPACE — Interactive Cosmos Journey"/>
<meta name="twitter:description" content="Travel from the Solar System through black holes, galaxies, and NASA/ISRO space missions in an interactive 3D cosmos experience."/>
<meta name="twitter:image" content="https://vidyainc.vercel.app/og/space.png"/>
<meta name="twitter:image:alt" content="VIDYA × SPACE interactive 3D cosmos journey preview"/>
<link rel="icon" href="/favicon.ico" sizes="any"/>
<link rel="icon" href="/icon.svg" type="image/svg+xml"/>
<link rel="apple-touch-icon" href="/apple-touch-icon.png" sizes="180x180" type="image/png"/>
```

#### Route `/lab` (title: 37 chars, description: 135 chars)

```html
<title>VIDYA Lab — Cognitive AI Architecture</title>
<meta name="theme-color" media="(prefers-color-scheme: light)" content="#FAFAF8"/>
<meta name="theme-color" media="(prefers-color-scheme: dark)" content="#141412"/>
<meta name="description" content="Twelve cognitive capabilities behind GINI — understanding, structured knowledge, reasoning, planning, verification, and learning goals."/>
<link rel="manifest" href="/manifest.webmanifest" crossorigin="use-credentials"/>
<link rel="canonical" href="https://vidyainc.vercel.app/lab"/>
<meta property="og:title" content="VIDYA Lab — Cognitive AI Architecture"/>
<meta property="og:description" content="Twelve cognitive capabilities behind GINI — understanding, structured knowledge, reasoning, planning, verification, and learning goals."/>
<meta property="og:url" content="https://vidyainc.vercel.app/lab"/>
<meta property="og:site_name" content="VIDYA"/>
<meta property="og:locale" content="en_IN"/>
<meta property="og:image" content="https://vidyainc.vercel.app/og/lab.png"/>
<meta property="og:image:width" content="1200"/>
<meta property="og:image:height" content="630"/>
<meta property="og:image:alt" content="VIDYA Lab twelve cognitive capabilities overview"/>
<meta property="og:type" content="website"/>
<meta name="twitter:card" content="summary_large_image"/>
<meta name="twitter:title" content="VIDYA Lab — Cognitive AI Architecture"/>
<meta name="twitter:description" content="Twelve cognitive capabilities behind GINI — understanding, structured knowledge, reasoning, planning, verification, and learning goals."/>
<meta name="twitter:image" content="https://vidyainc.vercel.app/og/lab.png"/>
<meta name="twitter:image:alt" content="VIDYA Lab twelve cognitive capabilities overview"/>
<link rel="icon" href="/favicon.ico" sizes="any"/>
<link rel="icon" href="/icon.svg" type="image/svg+xml"/>
<link rel="apple-touch-icon" href="/apple-touch-icon.png" sizes="180x180" type="image/png"/>
```

#### Route `/type-in` (title: 43 chars, description: 131 chars)

```html
<title>TYPE.IN — Tactile Typewriter Studio | VIDYA</title>
<meta name="theme-color" media="(prefers-color-scheme: light)" content="#FAFAF8"/>
<meta name="theme-color" media="(prefers-color-scheme: dark)" content="#141412"/>
<meta name="description" content="A calm mechanical typewriter &amp; poetry studio with live carriage motion, synthesized sound, paper tints, and 2x JPG card export."/>
<link rel="manifest" href="/manifest.webmanifest" crossorigin="use-credentials"/>
<link rel="canonical" href="https://vidyainc.vercel.app/type-in"/>
<meta property="og:title" content="TYPE.IN — Tactile Typewriter Studio | VIDYA"/>
<meta property="og:description" content="A calm mechanical typewriter &amp; poetry studio with live carriage motion, synthesized sound, paper tints, and 2x JPG card export."/>
<meta property="og:url" content="https://vidyainc.vercel.app/type-in"/>
<meta property="og:site_name" content="VIDYA"/>
<meta property="og:locale" content="en_IN"/>
<meta property="og:image" content="https://vidyainc.vercel.app/og/type-in.png"/>
<meta property="og:image:width" content="1200"/>
<meta property="og:image:height" content="630"/>
<meta property="og:image:alt" content="TYPE.IN mechanical typewriter studio preview"/>
<meta property="og:type" content="website"/>
<meta name="twitter:card" content="summary_large_image"/>
<meta name="twitter:title" content="TYPE.IN — Tactile Typewriter Studio | VIDYA"/>
<meta name="twitter:description" content="A calm mechanical typewriter &amp; poetry studio with live carriage motion, synthesized sound, paper tints, and 2x JPG card export."/>
<meta name="twitter:image" content="https://vidyainc.vercel.app/og/type-in.png"/>
<meta name="twitter:image:alt" content="TYPE.IN mechanical typewriter studio preview"/>
<link rel="icon" href="/favicon.ico" sizes="any"/>
<link rel="icon" href="/icon.svg" type="image/svg+xml"/>
<link rel="apple-touch-icon" href="/apple-touch-icon.png" sizes="180x180" type="image/png"/>
```

#### Route `/sangeet` (title: 46 chars, description: 128 chars)

```html
<title>Sangeet — Music &amp; Shared Jam Rooms | VIDYA</title>
<meta name="theme-color" media="(prefers-color-scheme: light)" content="#FAFAF8"/>
<meta name="theme-color" media="(prefers-color-scheme: dark)" content="#141412"/>
<meta name="description" content="Stream music distraction-free with a persistent player, playlists, search, and 6-digit Start a Jam synchronized listening rooms."/>
<link rel="manifest" href="/manifest.webmanifest" crossorigin="use-credentials"/>
<link rel="canonical" href="https://vidyainc.vercel.app/sangeet"/>
<meta property="og:title" content="Sangeet — Music &amp; Shared Jam Rooms | VIDYA"/>
<meta property="og:description" content="Stream music distraction-free with a persistent player, playlists, search, and 6-digit Start a Jam synchronized listening rooms."/>
<meta property="og:url" content="https://vidyainc.vercel.app/sangeet"/>
<meta property="og:site_name" content="VIDYA"/>
<meta property="og:locale" content="en_IN"/>
<meta property="og:image" content="https://vidyainc.vercel.app/og/sangeet.png"/>
<meta property="og:image:width" content="1200"/>
<meta property="og:image:height" content="630"/>
<meta property="og:image:alt" content="Sangeet audio streaming and Jam rooms preview"/>
<meta property="og:type" content="website"/>
<meta name="twitter:card" content="summary_large_image"/>
<meta name="twitter:title" content="Sangeet — Music &amp; Shared Jam Rooms | VIDYA"/>
<meta name="twitter:description" content="Stream music distraction-free with a persistent player, playlists, search, and 6-digit Start a Jam synchronized listening rooms."/>
<meta name="twitter:image" content="https://vidyainc.vercel.app/og/sangeet.png"/>
<meta name="twitter:image:alt" content="Sangeet audio streaming and Jam rooms preview"/>
<link rel="icon" href="/favicon.ico" sizes="any"/>
<link rel="icon" href="/icon.svg" type="image/svg+xml"/>
<link rel="apple-touch-icon" href="/apple-touch-icon.png" sizes="180x180" type="image/png"/>
```

#### Route `/bio-forge` (title: 38 chars, description: 138 chars)

```html
<title>BIO FORGE — Sequence Workbench | VIDYA</title>
<meta name="theme-color" media="(prefers-color-scheme: light)" content="#FAFAF8"/>
<meta name="theme-color" media="(prefers-color-scheme: dark)" content="#141412"/>
<meta name="description" content="Instant DNA, RNA &amp; protein sequence analysis — base counts, GC content, reverse complement, translation, and biology learning Q&amp;A."/>
<link rel="manifest" href="/manifest.webmanifest" crossorigin="use-credentials"/>
<link rel="canonical" href="https://vidyainc.vercel.app/bio-forge"/>
<meta property="og:title" content="BIO FORGE — Sequence Workbench | VIDYA"/>
<meta property="og:description" content="Instant DNA, RNA &amp; protein sequence analysis — base counts, GC content, reverse complement, translation, and biology learning Q&amp;A."/>
<meta property="og:url" content="https://vidyainc.vercel.app/bio-forge"/>
<meta property="og:site_name" content="VIDYA"/>
<meta property="og:locale" content="en_IN"/>
<meta property="og:image" content="https://vidyainc.vercel.app/og/bio-forge.png"/>
<meta property="og:image:width" content="1200"/>
<meta property="og:image:height" content="630"/>
<meta property="og:image:alt" content="BIO FORGE DNA, RNA and protein workbench preview"/>
<meta property="og:type" content="website"/>
<meta name="twitter:card" content="summary_large_image"/>
<meta name="twitter:title" content="BIO FORGE — Sequence Workbench | VIDYA"/>
<meta name="twitter:description" content="Instant DNA, RNA &amp; protein sequence analysis — base counts, GC content, reverse complement, translation, and biology learning Q&amp;A."/>
<meta name="twitter:image" content="https://vidyainc.vercel.app/og/bio-forge.png"/>
<meta name="twitter:image:alt" content="BIO FORGE DNA, RNA and protein workbench preview"/>
<link rel="icon" href="/favicon.ico" sizes="any"/>
<link rel="icon" href="/icon.svg" type="image/svg+xml"/>
<link rel="apple-touch-icon" href="/apple-touch-icon.png" sizes="180x180" type="image/png"/>
```

#### Route `/planner` (title: 42 chars, description: 123 chars)

```html
<title>PLANNER — Structured Goal Roadmaps | VIDYA</title>
<meta name="theme-color" media="(prefers-color-scheme: light)" content="#FAFAF8"/>
<meta name="theme-color" media="(prefers-color-scheme: dark)" content="#141412"/>
<meta name="description" content="Turn any goal, deadline, and daily hour budget into ordered milestones and checkable tasks saved privately in your browser."/>
<link rel="manifest" href="/manifest.webmanifest" crossorigin="use-credentials"/>
<link rel="canonical" href="https://vidyainc.vercel.app/planner"/>
<meta property="og:title" content="PLANNER — Structured Goal Roadmaps | VIDYA"/>
<meta property="og:description" content="Turn any goal, deadline, and daily hour budget into ordered milestones and checkable tasks saved privately in your browser."/>
<meta property="og:url" content="https://vidyainc.vercel.app/planner"/>
<meta property="og:site_name" content="VIDYA"/>
<meta property="og:locale" content="en_IN"/>
<meta property="og:image" content="https://vidyainc.vercel.app/og/planner.png"/>
<meta property="og:image:width" content="1200"/>
<meta property="og:image:height" content="630"/>
<meta property="og:image:alt" content="PLANNER structured goal roadmap preview"/>
<meta property="og:type" content="website"/>
<meta name="twitter:card" content="summary_large_image"/>
<meta name="twitter:title" content="PLANNER — Structured Goal Roadmaps | VIDYA"/>
<meta name="twitter:description" content="Turn any goal, deadline, and daily hour budget into ordered milestones and checkable tasks saved privately in your browser."/>
<meta name="twitter:image" content="https://vidyainc.vercel.app/og/planner.png"/>
<meta name="twitter:image:alt" content="PLANNER structured goal roadmap preview"/>
<link rel="icon" href="/favicon.ico" sizes="any"/>
<link rel="icon" href="/icon.svg" type="image/svg+xml"/>
<link rel="apple-touch-icon" href="/apple-touch-icon.png" sizes="180x180" type="image/png"/>
```

#### Route `/calculator` (title: 48 chars, description: 133 chars)

```html
<title>CALCULATOR — Step-by-Step Math &amp; OCR | VIDYA</title>
<meta name="theme-color" media="(prefers-color-scheme: light)" content="#FAFAF8"/>
<meta name="theme-color" media="(prefers-color-scheme: dark)" content="#141412"/>
<meta name="description" content="Step-by-step arithmetic, equations, derivatives, integrals, and on-device camera OCR math recognition computed right in your browser."/>
<link rel="manifest" href="/manifest.webmanifest" crossorigin="use-credentials"/>
<link rel="canonical" href="https://vidyainc.vercel.app/calculator"/>
<meta property="og:title" content="CALCULATOR — Step-by-Step Math &amp; OCR | VIDYA"/>
<meta property="og:description" content="Step-by-step arithmetic, equations, derivatives, integrals, and on-device camera OCR math recognition computed right in your browser."/>
<meta property="og:url" content="https://vidyainc.vercel.app/calculator"/>
<meta property="og:site_name" content="VIDYA"/>
<meta property="og:locale" content="en_IN"/>
<meta property="og:image" content="https://vidyainc.vercel.app/og/calculator.png"/>
<meta property="og:image:width" content="1200"/>
<meta property="og:image:height" content="630"/>
<meta property="og:image:alt" content="CALCULATOR step-by-step math and camera OCR preview"/>
<meta property="og:type" content="website"/>
<meta name="twitter:card" content="summary_large_image"/>
<meta name="twitter:title" content="CALCULATOR — Step-by-Step Math &amp; OCR | VIDYA"/>
<meta name="twitter:description" content="Step-by-step arithmetic, equations, derivatives, integrals, and on-device camera OCR math recognition computed right in your browser."/>
<meta name="twitter:image" content="https://vidyainc.vercel.app/og/calculator.png"/>
<meta name="twitter:image:alt" content="CALCULATOR step-by-step math and camera OCR preview"/>
<link rel="icon" href="/favicon.ico" sizes="any"/>
<link rel="icon" href="/icon.svg" type="image/svg+xml"/>
<link rel="apple-touch-icon" href="/apple-touch-icon.png" sizes="180x180" type="image/png"/>
```

#### Route `/projects/type-in` (title: 38 chars, description: 125 chars)

```html
<title>TYPE.IN Overview — App Details | VIDYA</title>
<meta name="theme-color" media="(prefers-color-scheme: light)" content="#FAFAF8"/>
<meta name="theme-color" media="(prefers-color-scheme: dark)" content="#141412"/>
<meta name="description" content="Overview of TYPE.IN, VIDYA&#x27;s tactile mechanical typewriter and poetry studio with carriage sound and 2x JPG card export."/>
<link rel="manifest" href="/manifest.webmanifest" crossorigin="use-credentials"/>
<link rel="canonical" href="https://vidyainc.vercel.app/projects/type-in"/>
<meta property="og:title" content="TYPE.IN Overview — App Details | VIDYA"/>
<meta property="og:description" content="Overview of TYPE.IN, VIDYA&#x27;s tactile mechanical typewriter and poetry studio with carriage sound and 2x JPG card export."/>
<meta property="og:url" content="https://vidyainc.vercel.app/projects/type-in"/>
<meta property="og:site_name" content="VIDYA"/>
<meta property="og:locale" content="en_IN"/>
<meta property="og:image" content="https://vidyainc.vercel.app/og/projects-type-in.png"/>
<meta property="og:image:width" content="1200"/>
<meta property="og:image:height" content="630"/>
<meta property="og:image:alt" content="TYPE.IN project overview preview"/>
<meta property="og:type" content="website"/>
<meta name="twitter:card" content="summary_large_image"/>
<meta name="twitter:title" content="TYPE.IN Overview — App Details | VIDYA"/>
<meta name="twitter:description" content="Overview of TYPE.IN, VIDYA&#x27;s tactile mechanical typewriter and poetry studio with carriage sound and 2x JPG card export."/>
<meta name="twitter:image" content="https://vidyainc.vercel.app/og/projects-type-in.png"/>
<meta name="twitter:image:alt" content="TYPE.IN project overview preview"/>
<link rel="icon" href="/favicon.ico" sizes="any"/>
<link rel="icon" href="/icon.svg" type="image/svg+xml"/>
<link rel="apple-touch-icon" href="/apple-touch-icon.png" sizes="180x180" type="image/png"/>
```

#### Route `/projects/sangeet` (title: 38 chars, description: 114 chars)

```html
<title>Sangeet Overview — App Details | VIDYA</title>
<meta name="theme-color" media="(prefers-color-scheme: light)" content="#FAFAF8"/>
<meta name="theme-color" media="(prefers-color-scheme: dark)" content="#141412"/>
<meta name="description" content="Overview of Sangeet, VIDYA&#x27;s calm audio streaming player with background playback and synchronized Jam rooms."/>
<link rel="manifest" href="/manifest.webmanifest" crossorigin="use-credentials"/>
<link rel="canonical" href="https://vidyainc.vercel.app/projects/sangeet"/>
<meta property="og:title" content="Sangeet Overview — App Details | VIDYA"/>
<meta property="og:description" content="Overview of Sangeet, VIDYA&#x27;s calm audio streaming player with background playback and synchronized Jam rooms."/>
<meta property="og:url" content="https://vidyainc.vercel.app/projects/sangeet"/>
<meta property="og:site_name" content="VIDYA"/>
<meta property="og:locale" content="en_IN"/>
<meta property="og:image" content="https://vidyainc.vercel.app/og/projects-sangeet.png"/>
<meta property="og:image:width" content="1200"/>
<meta property="og:image:height" content="630"/>
<meta property="og:image:alt" content="Sangeet project overview preview"/>
<meta property="og:type" content="website"/>
<meta name="twitter:card" content="summary_large_image"/>
<meta name="twitter:title" content="Sangeet Overview — App Details | VIDYA"/>
<meta name="twitter:description" content="Overview of Sangeet, VIDYA&#x27;s calm audio streaming player with background playback and synchronized Jam rooms."/>
<meta name="twitter:image" content="https://vidyainc.vercel.app/og/projects-sangeet.png"/>
<meta name="twitter:image:alt" content="Sangeet project overview preview"/>
<link rel="icon" href="/favicon.ico" sizes="any"/>
<link rel="icon" href="/icon.svg" type="image/svg+xml"/>
<link rel="apple-touch-icon" href="/apple-touch-icon.png" sizes="180x180" type="image/png"/>
```

#### Route `/projects/bio-forge` (title: 40 chars, description: 122 chars)

```html
<title>BIO FORGE Overview — App Details | VIDYA</title>
<meta name="theme-color" media="(prefers-color-scheme: light)" content="#FAFAF8"/>
<meta name="theme-color" media="(prefers-color-scheme: dark)" content="#141412"/>
<meta name="description" content="Overview of BIO FORGE, VIDYA&#x27;s sequence analysis workbench for DNA, RNA, proteins, and learning-only biology Q&amp;A."/>
<link rel="manifest" href="/manifest.webmanifest" crossorigin="use-credentials"/>
<link rel="canonical" href="https://vidyainc.vercel.app/projects/bio-forge"/>
<meta property="og:title" content="BIO FORGE Overview — App Details | VIDYA"/>
<meta property="og:description" content="Overview of BIO FORGE, VIDYA&#x27;s sequence analysis workbench for DNA, RNA, proteins, and learning-only biology Q&amp;A."/>
<meta property="og:url" content="https://vidyainc.vercel.app/projects/bio-forge"/>
<meta property="og:site_name" content="VIDYA"/>
<meta property="og:locale" content="en_IN"/>
<meta property="og:image" content="https://vidyainc.vercel.app/og/projects-bio-forge.png"/>
<meta property="og:image:width" content="1200"/>
<meta property="og:image:height" content="630"/>
<meta property="og:image:alt" content="BIO FORGE project overview preview"/>
<meta property="og:type" content="website"/>
<meta name="twitter:card" content="summary_large_image"/>
<meta name="twitter:title" content="BIO FORGE Overview — App Details | VIDYA"/>
<meta name="twitter:description" content="Overview of BIO FORGE, VIDYA&#x27;s sequence analysis workbench for DNA, RNA, proteins, and learning-only biology Q&amp;A."/>
<meta name="twitter:image" content="https://vidyainc.vercel.app/og/projects-bio-forge.png"/>
<meta name="twitter:image:alt" content="BIO FORGE project overview preview"/>
<link rel="icon" href="/favicon.ico" sizes="any"/>
<link rel="icon" href="/icon.svg" type="image/svg+xml"/>
<link rel="apple-touch-icon" href="/apple-touch-icon.png" sizes="180x180" type="image/png"/>
```

#### Route `/projects/planner` (title: 38 chars, description: 113 chars)

```html
<title>PLANNER Overview — App Details | VIDYA</title>
<meta name="theme-color" media="(prefers-color-scheme: light)" content="#FAFAF8"/>
<meta name="theme-color" media="(prefers-color-scheme: dark)" content="#141412"/>
<meta name="description" content="Overview of PLANNER, VIDYA&#x27;s structured milestone and goal decomposition tool saved locally in your browser."/>
<link rel="manifest" href="/manifest.webmanifest" crossorigin="use-credentials"/>
<link rel="canonical" href="https://vidyainc.vercel.app/projects/planner"/>
<meta property="og:title" content="PLANNER Overview — App Details | VIDYA"/>
<meta property="og:description" content="Overview of PLANNER, VIDYA&#x27;s structured milestone and goal decomposition tool saved locally in your browser."/>
<meta property="og:url" content="https://vidyainc.vercel.app/projects/planner"/>
<meta property="og:site_name" content="VIDYA"/>
<meta property="og:locale" content="en_IN"/>
<meta property="og:image" content="https://vidyainc.vercel.app/og/projects-planner.png"/>
<meta property="og:image:width" content="1200"/>
<meta property="og:image:height" content="630"/>
<meta property="og:image:alt" content="PLANNER project overview preview"/>
<meta property="og:type" content="website"/>
<meta name="twitter:card" content="summary_large_image"/>
<meta name="twitter:title" content="PLANNER Overview — App Details | VIDYA"/>
<meta name="twitter:description" content="Overview of PLANNER, VIDYA&#x27;s structured milestone and goal decomposition tool saved locally in your browser."/>
<meta name="twitter:image" content="https://vidyainc.vercel.app/og/projects-planner.png"/>
<meta name="twitter:image:alt" content="PLANNER project overview preview"/>
<link rel="icon" href="/favicon.ico" sizes="any"/>
<link rel="icon" href="/icon.svg" type="image/svg+xml"/>
<link rel="apple-touch-icon" href="/apple-touch-icon.png" sizes="180x180" type="image/png"/>
```

#### Route `/projects/calculator` (title: 41 chars, description: 117 chars)

```html
<title>CALCULATOR Overview — App Details | VIDYA</title>
<meta name="theme-color" media="(prefers-color-scheme: light)" content="#FAFAF8"/>
<meta name="theme-color" media="(prefers-color-scheme: dark)" content="#141412"/>
<meta name="description" content="Overview of CALCULATOR, VIDYA&#x27;s step-by-step symbolic mathematics solver and private in-browser camera OCR tool."/>
<link rel="manifest" href="/manifest.webmanifest" crossorigin="use-credentials"/>
<link rel="canonical" href="https://vidyainc.vercel.app/projects/calculator"/>
<meta property="og:title" content="CALCULATOR Overview — App Details | VIDYA"/>
<meta property="og:description" content="Overview of CALCULATOR, VIDYA&#x27;s step-by-step symbolic mathematics solver and private in-browser camera OCR tool."/>
<meta property="og:url" content="https://vidyainc.vercel.app/projects/calculator"/>
<meta property="og:site_name" content="VIDYA"/>
<meta property="og:locale" content="en_IN"/>
<meta property="og:image" content="https://vidyainc.vercel.app/og/projects-calculator.png"/>
<meta property="og:image:width" content="1200"/>
<meta property="og:image:height" content="630"/>
<meta property="og:image:alt" content="CALCULATOR project overview preview"/>
<meta property="og:type" content="website"/>
<meta name="twitter:card" content="summary_large_image"/>
<meta name="twitter:title" content="CALCULATOR Overview — App Details | VIDYA"/>
<meta name="twitter:description" content="Overview of CALCULATOR, VIDYA&#x27;s step-by-step symbolic mathematics solver and private in-browser camera OCR tool."/>
<meta name="twitter:image" content="https://vidyainc.vercel.app/og/projects-calculator.png"/>
<meta name="twitter:image:alt" content="CALCULATOR project overview preview"/>
<link rel="icon" href="/favicon.ico" sizes="any"/>
<link rel="icon" href="/icon.svg" type="image/svg+xml"/>
<link rel="apple-touch-icon" href="/apple-touch-icon.png" sizes="180x180" type="image/png"/>
```

#### Route `/privacy` (title: 47 chars, description: 138 chars)

```html
<title>Privacy Policy — Trust &amp; Local Data | VIDYA</title>
<meta name="theme-color" media="(prefers-color-scheme: light)" content="#FAFAF8"/>
<meta name="theme-color" media="(prefers-color-scheme: dark)" content="#141412"/>
<meta name="description" content="How VIDYA handles data across GINI, CALCULATOR camera OCR, TYPE.IN audio, Sangeet Jam rooms, local browser storage, and deletion controls."/>
<link rel="manifest" href="/manifest.webmanifest" crossorigin="use-credentials"/>
<link rel="canonical" href="https://vidyainc.vercel.app/privacy"/>
<meta property="og:title" content="Privacy Policy — Trust &amp; Local Data | VIDYA"/>
<meta property="og:description" content="How VIDYA handles data across GINI, CALCULATOR camera OCR, TYPE.IN audio, Sangeet Jam rooms, local browser storage, and deletion controls."/>
<meta property="og:url" content="https://vidyainc.vercel.app/privacy"/>
<meta property="og:site_name" content="VIDYA"/>
<meta property="og:locale" content="en_IN"/>
<meta property="og:image" content="https://vidyainc.vercel.app/og/privacy.png"/>
<meta property="og:image:width" content="1200"/>
<meta property="og:image:height" content="630"/>
<meta property="og:image:alt" content="VIDYA Privacy Policy overview"/>
<meta property="og:type" content="website"/>
<meta name="twitter:card" content="summary_large_image"/>
<meta name="twitter:title" content="Privacy Policy — Trust &amp; Local Data | VIDYA"/>
<meta name="twitter:description" content="How VIDYA handles data across GINI, CALCULATOR camera OCR, TYPE.IN audio, Sangeet Jam rooms, local browser storage, and deletion controls."/>
<meta name="twitter:image" content="https://vidyainc.vercel.app/og/privacy.png"/>
<meta name="twitter:image:alt" content="VIDYA Privacy Policy overview"/>
<link rel="icon" href="/favicon.ico" sizes="any"/>
<link rel="icon" href="/icon.svg" type="image/svg+xml"/>
<link rel="apple-touch-icon" href="/apple-touch-icon.png" sizes="180x180" type="image/png"/>
```

#### Route `/terms` (title: 20 chars, description: 135 chars)

```html
<title>Terms of Use — VIDYA</title>
<meta name="theme-color" media="(prefers-color-scheme: light)" content="#FAFAF8"/>
<meta name="theme-color" media="(prefers-color-scheme: dark)" content="#141412"/>
<meta name="description" content="Plain-language Terms of Use for VIDYA applications including GINI, TYPE.IN, Sangeet, BIO FORGE, PLANNER, CALCULATOR, and VIDYA × SPACE."/>
<link rel="manifest" href="/manifest.webmanifest" crossorigin="use-credentials"/>
<link rel="canonical" href="https://vidyainc.vercel.app/terms"/>
<meta property="og:title" content="Terms of Use — VIDYA"/>
<meta property="og:description" content="Plain-language Terms of Use for VIDYA applications including GINI, TYPE.IN, Sangeet, BIO FORGE, PLANNER, CALCULATOR, and VIDYA × SPACE."/>
<meta property="og:url" content="https://vidyainc.vercel.app/terms"/>
<meta property="og:site_name" content="VIDYA"/>
<meta property="og:locale" content="en_IN"/>
<meta property="og:image" content="https://vidyainc.vercel.app/og/terms.png"/>
<meta property="og:image:width" content="1200"/>
<meta property="og:image:height" content="630"/>
<meta property="og:image:alt" content="VIDYA Terms of Use overview"/>
<meta property="og:type" content="website"/>
<meta name="twitter:card" content="summary_large_image"/>
<meta name="twitter:title" content="Terms of Use — VIDYA"/>
<meta name="twitter:description" content="Plain-language Terms of Use for VIDYA applications including GINI, TYPE.IN, Sangeet, BIO FORGE, PLANNER, CALCULATOR, and VIDYA × SPACE."/>
<meta name="twitter:image" content="https://vidyainc.vercel.app/og/terms.png"/>
<meta name="twitter:image:alt" content="VIDYA Terms of Use overview"/>
<link rel="icon" href="/favicon.ico" sizes="any"/>
<link rel="icon" href="/icon.svg" type="image/svg+xml"/>
<link rel="apple-touch-icon" href="/apple-touch-icon.png" sizes="180x180" type="image/png"/>
```

#### Route `/contact` (title: 44 chars, description: 118 chars)

```html
<title>Contact — Send Feedback or Questions | VIDYA</title>
<meta name="theme-color" media="(prefers-color-scheme: light)" content="#FAFAF8"/>
<meta name="theme-color" media="(prefers-color-scheme: dark)" content="#141412"/>
<meta name="description" content="Reach the VIDYA team with feedback, bug reports, security notes, or privacy requests using our validated contact form."/>
<link rel="manifest" href="/manifest.webmanifest" crossorigin="use-credentials"/>
<link rel="canonical" href="https://vidyainc.vercel.app/contact"/>
<meta property="og:title" content="Contact — Send Feedback or Questions | VIDYA"/>
<meta property="og:description" content="Reach the VIDYA team with feedback, bug reports, security notes, or privacy requests using our validated contact form."/>
<meta property="og:url" content="https://vidyainc.vercel.app/contact"/>
<meta property="og:site_name" content="VIDYA"/>
<meta property="og:locale" content="en_IN"/>
<meta property="og:image" content="https://vidyainc.vercel.app/og/contact.png"/>
<meta property="og:image:width" content="1200"/>
<meta property="og:image:height" content="630"/>
<meta property="og:image:alt" content="Contact VIDYA preview"/>
<meta property="og:type" content="website"/>
<meta name="twitter:card" content="summary_large_image"/>
<meta name="twitter:title" content="Contact — Send Feedback or Questions | VIDYA"/>
<meta name="twitter:description" content="Reach the VIDYA team with feedback, bug reports, security notes, or privacy requests using our validated contact form."/>
<meta name="twitter:image" content="https://vidyainc.vercel.app/og/contact.png"/>
<meta name="twitter:image:alt" content="Contact VIDYA preview"/>
<link rel="icon" href="/favicon.ico" sizes="any"/>
<link rel="icon" href="/icon.svg" type="image/svg+xml"/>
<link rel="apple-touch-icon" href="/apple-touch-icon.png" sizes="180x180" type="image/png"/>
```

