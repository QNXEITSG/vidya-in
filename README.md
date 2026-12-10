# VIDYA — Independent Software & Intelligence

**Built in India. Built to last. Everything begins with knowledge.**

VIDYA is a web studio bringing together a local AI assistant and focused creative, scientific, mathematical, planning, and exploratory instruments built around **privacy by design**.

Live URL: <https://vidyainc.vercel.app>  
Repository: `Vidya-Inc/vidya-in`

---

## Included Applications

| App | Route | Purpose |
| --- | --- | --- |
| **GINI** | `/gini` | Local AI workspace running on `anna-1` with local memory, document search, and offline arithmetic fallback |
| **TYPE.IN** | `/type-in` | Tactile mechanical typewriter & poetry studio with spring carriage motion, Web Audio synthesis, paper/ink styles, and 2× JPG card export |
| **Sangeet** | `/sangeet` | Ad-free music discovery + real-time 6-digit **Start a Jam** rooms (max 4 listeners, timestamp sync, SSE reconnect) |
| **BIO FORGE** | `/bio-forge` | Offline Web Worker DNA/RNA/protein analyzer (FASTA parser, GC%, reverse complement, 3-frame translation) |
| **PLANNER** | `/planner` | Goal-to-milestone scheduler with inline feasibility checks, task reordering, and RFC 5545 `.ics` export |
| **CALCULATOR** | `/calculator` | Symbolic math & calculus solver (`mathjs` + `nerdamer`) with MathML steps and on-device OCR scanning |
| **VIDYA × SPACE** | `/space` | Lazy-loaded Three.js & GSAP interactive journey across the Solar System, black holes, galaxies, and ISRO/NASA missions |
| **VIDYA Lab** | `/lab` | Technical specification of VIDYA's cognitive loop and honest `Ships today vs Roadmap` table |

---

## Local Setup

Requirements: **Node.js >= 22**, **npm >= 10**.

```bash
npm ci
cp .env.example .env.local   # optional: configure local GINI backend URL or contact relay
npm run dev
```

Open <http://127.0.0.1:3000>. Every app except live external AI / online Sangeet search operates locally even with zero `.env.local` keys set.

### Connecting GINI to a Local Backend

By default on public deployments (when no local backend runs on the server host), `/gini` immediately settles cleanly into **Offline** mode and serves verified offline starter overviews and exact arithmetic without hanging on `Connecting…`.

To enable open-ended local AI responses and document search (`GINI_DOCS_DIR`):

1. Start your local `anna-1` GINI FastAPI server (`http://127.0.0.1:8000` by default) or Ollama runtime (`http://127.0.0.1:11434`).
2. Ensure `.env.local` matches your local host ports (`GINI_SERVER_URL`, `GINI_RUNTIME`, `GINI_MODEL`, `GINI_DOCS_DIR`).
3. Visit `/gini` and click **Retry** (the browser only probes `127.0.0.1:8000` directly when explicitly retried so clean initial page loads produce zero console errors).

---

## Scripts (`package.json`)

| Script | Purpose |
| --- | --- |
| `npm run dev` | Start Next.js development server |
| `npm run build` | Build production bundle (`next build`) |
| `npm run start` | Serve built production server (`next start`) |
| `npm run lint` | Run ESLint (hooks, jsx-a11y, `@next/next`, import sorting, zero `console.log`) |
| `npm run typecheck` | Run TypeScript compiler in strict mode (`tsc --noEmit`) |
| `npm test` | Run Vitest unit and React component suites |
| `npm run test:coverage` | Run Vitest suite and enforce >=80% line coverage on core modules |
| `npm run test:e2e` | Run Playwright E2E, visual, and axe specs (`chromium` + `mobile-chromium`) |
| `npm run test:a11y` | Run `axe-core` WCAG 2.2 AA scan across all routes in light & dark themes |
| `npm run analyze` | Inspect `.next/static/chunks` gzip bundle breakdown |
| `npm run lhci` | Run mobile Lighthouse budget check (`Perf >= 90`, `A11y >= 95`, `BP >= 95`, `SEO = 100`, `CLS <= 0.1`) |
| `npm run smoke` | Run post-deploy HTTP, metadata, header, sitemap, robots, and `/api/health` verification |

---

## Architecture Overview

See [`docs/architecture.md`](docs/architecture.md) for full route maps, storage schemas, and service worker caching rules.

- **Routing & Rendering:** Next.js App Router (`app/`), statically prerendering marketing/utility pages and dynamic-loading heavy interactive islands (`SPACE`, math engine, TYPE.IN canvas exporter, Tesseract OCR).
- **Single-Source Content Data:** Apps, navigation links, footer links, status badges (`New`, `Beta`, `Live`, `Local`), Lab capabilities, and centralized UI copy live under `data/`.
- **Design System & Shell:** Shared CSS tokens in `app/globals.css`, reusable accessible primitives in `components/ui/`, sticky header & mobile focus-trapped drawer in `components/SideNav.tsx`.
- **Observability & Safety:** Cookieless no-op-by-default telemetry (`lib/observability/`), client/server error tracking, strict startup env check (`lib/env.ts` + `instrumentation.ts`), CSP and security headers in `vercel.json`.

### How to Add a New App

1. Add a new entry object in [`data/apps.ts`](data/apps.ts) (slug, name, badge, summary, SEO fields, `href`). Navigation, Home card grid, metadata, sitemap, and badge counts update automatically.
2. Create its route under `app/<slug>/page.tsx` using `buildPageMetadata(...)` from [`lib/metadata.ts`](lib/metadata.ts) and `<JsonLd>` from [`lib/jsonld.ts`](lib/jsonld.ts).
3. Add a `1200x630` preview image under `public/og/<slug>.png` and register any offline shell needs in [`public/sw.js`](public/sw.js).

---

## Environment Variables

See [`.env.example`](.env.example). Every runtime variable is optional for local offline development; URL syntax and runtime enums are validated on Node server boot via `lib/env.ts`.

---

## Deployment

VIDYA deploys to Vercel with `vercel.json` enforcing security headers (`HSTS`, `nosniff`, `X-Frame-Options: DENY`, scoped `Permissions-Policy`, `COOP`, and strict `CSP`).

- **Preview deploy:** `vercel deploy`
- **Verify preview:** `node scripts/smoke.mjs <preview-url>`
- **Operations & rollback:** See [`docs/runbook.md`](docs/runbook.md) and [`docs/release-checklist.md`](docs/release-checklist.md).
