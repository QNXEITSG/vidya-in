# VIDYA Frontend — Stage 0 Inventory

Generated during **Stage 1 · Task 0** on branch `stage-1` (`5188ec8` baseline).

---

## 1. Platform, Tooling & Configuration

| Aspect | Value Observed |
|---|---|
| Framework & Router | Next.js `^14.2.5` (installed `14.2.35`), App Router (`app/`) |
| Language & Runtime | TypeScript `^5.5.4` (`strict: true`), React `^18.3.1`, Node.js `v26.14.0` |
| Package Manager | `npm` (`11.21.3`, lockfile `package-lock.json`) |
| Styling | Tailwind CSS `^3.4.10` (`tailwind.config.ts`) + CSS variables in `app/globals.css` (`:root` + `[data-theme="dark"]`) |
| UI / 3D / Math Libraries | `lucide-react`, `framer-motion`, `three`, `@react-three/fiber`, `@react-three/drei`, `gsap`, `mathjs`, `nerdamer`, `tesseract.js` |
| Scripts (`package.json`) | `dev` (`next dev`), `build` (`next build`), `start` (`next start`), `lint` (`next lint`); `vitest.config.ts` present for tests |
| ESLint Config | `.eslintrc.json`: `extends: ["next/core-web-vitals"]` |
| Deploy Config | No `vercel.json` in repo (uses Vercel Next.js defaults). Target domain: `https://vidyainc.vercel.app` |
| Security Headers (`next.config.mjs`) | `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`, `Permissions-Policy: camera=(self), microphone=(), geolocation=()` |

---

## 2. Environment Variables & GINI Backend / Health Endpoints

From `.env.example`, `lib/llm.ts`, `app/api/chat/route.ts`, `lib/api-guard.ts`, and `components/GiniChat.tsx`:

- **Server-only Environment Variables** (no `NEXT_PUBLIC_*` vars currently configured):
  - `GINI_SERVER_URL` (default `http://127.0.0.1:8000`)
  - `GINI_RUNTIME` (`ollama` / `llamacpp`)
  - `GINI_OLLAMA_URL` (default `http://127.0.0.1:11434`)
  - `GINI_MODEL` (default `anna-1`)
  - `GINI_DOCS_DIR` (`../gini/server/data/documents`)
  - `GROQ_API_KEY` (optional — used by `/api/plan` and `/api/ask-bioforge`; GINI does not use Groq)
  - `GROQ_MODEL` (optional override for Groq routes)
  - Vercel runtime vars read in `lib/api-guard.ts`: `VERCEL`, `VERCEL_URL`, `VERCEL_BRANCH_URL`
- **GINI Health & Chat Endpoints:**
  - App Router health endpoint: `GET /api/chat` (`app/api/chat/route.ts`), which calls `probeLocalBackend()` (`lib/llm.ts`) checking `GINI_SERVER_URL/health`, configured runtime tags/health, and local docs count, returning `{ status: "healthy" | "degraded", backend, model, localDocsCount }`.
  - App Router chat endpoint: `POST /api/chat` (`app/api/chat/route.ts`) running fast arithmetic/date/fact tools + local docs + local backend proxy.
  - Direct local-machine probe in `components/GiniChat.tsx`: pings `http://127.0.0.1:8000/health` (1.5s timeout), obtains guest token via `POST http://127.0.0.1:8000/auth/guest` (stored in `sessionStorage`), and sends to `POST http://127.0.0.1:8000/chat/send`.

---

## 3. Complete Route Inventory

### Page Routes
| Route | File | Metadata Location & Baseline Notes |
|---|---|---|
| `/` | `app/page.tsx` | Inherits `app/layout.tsx` default metadata (no route-specific OG/Twitter/canonical) |
| `/gini` | `app/gini/page.tsx` | Route `metadata` (`title`, `description` only; inherits layout OG) |
| `/space` | `app/space/page.tsx` | Route `metadata` (`title`, `description` only) |
| `/lab` | `app/lab/page.tsx` | Route `metadata` (`title`, `description` only) |
| `/type-in` | `app/type-in/page.tsx` | Route `metadata` (`title`, `description` only) |
| `/sangeet` | `app/sangeet/page.tsx` | Route `metadata` (`title`, `description` only) |
| `/bio-forge` | `app/bio-forge/page.tsx` | Route `metadata` (`title`, `description` only) |
| `/planner` | `app/planner/page.tsx` | Route `metadata` (`title`, `description` only) |
| `/calculator` | `app/calculator/page.tsx` | Route `metadata` (`title`, `description` only) |
| `/echofy` | `app/echofy/page.tsx` | Permanent redirect to `/sangeet` (legacy alias) |
| `/projects/type-in` | `app/projects/type-in/page.tsx` | Project overview wrapper (`metadata` title & description) |
| `/projects/sangeet` | `app/projects/sangeet/page.tsx` | Project overview wrapper |
| `/projects/bio-forge` | `app/projects/bio-forge/page.tsx` | Project overview wrapper |
| `/projects/planner` | `app/projects/planner/page.tsx` | Project overview wrapper |
| `/projects/calculator` | `app/projects/calculator/page.tsx` | Project overview wrapper |
| `/projects/echofy` | `app/projects/echofy/page.tsx` | Permanent redirect to `/projects/sangeet` |

### API Routes (`app/api/*`)
| Endpoint | File | Purpose |
|---|---|---|
| `GET / POST /api/chat` | `app/api/chat/route.ts` | GINI health check and chat completion / fast-tools fallback |
| `POST /api/ask-bioforge` | `app/api/ask-bioforge/route.ts` | Learning biology Q&A (Groq-backed with origin + rate guard) |
| `POST /api/plan` | `app/api/plan/route.ts` | Goal planner generation (`ai` via Groq or deterministic `fallback`) |
| `GET /api/echofy/home` | `app/api/echofy/home/route.ts` | Sangeet browse home shelves (server InnerTube proxy) |
| `GET /api/echofy/browse` | `app/api/echofy/browse/route.ts` | Sangeet album/playlist browse |
| `GET /api/echofy/search` | `app/api/echofy/search/route.ts` | Sangeet track/album search |
| `POST /api/echofy/jam` | `app/api/echofy/jam/route.ts` | Create/join 6-digit Sangeet Jam room (in-memory store, max 4 members) |
| `GET / PATCH / DELETE /api/echofy/jam/[code]` | `app/api/echofy/jam/[code]/route.ts` | Jam SSE/sync stream, host state updates, leave/end |

---

## 4. Shared Layout, Components, Styles & Fonts

- **Root Layout (`app/layout.tsx`):**
  - Renders `<html lang="en" suppressHydrationWarning>` with pre-paint inline `<script>` (`themeInit`) reading `localStorage("vidya-theme")` or `prefers-color-scheme: dark` and setting `document.documentElement.dataset.theme`.
  - Wraps app in `ThemeProvider` -> `EchofyPlayerProvider` -> `SideNav` -> `<main>{children}</main>` -> `EchofyMiniPlayer`.
- **Fonts (`next/font/google` in `app/layout.tsx`):**
  - `Inter` (`--font-inter`), `Courier_Prime` (`--font-courier-prime`), `Dancing_Script` (`--font-dancing-script`).
- **Global Styles:**
  - `app/globals.css`: theme CSS custom properties, utility classes (`.h-safe-screen`, `.btn-primary`, `.btn-secondary`, `.btn-ghost`, `.bg-arch-grid`, `.stagger`, `.reveal`, `.no-scrollbar`, `prefers-reduced-motion` media query).
  - `components/cosmos/Cosmos.module.css`: scoped styles for `/space`.
- **Shared Chrome Components (`components/`):**
  - `SideNav.tsx`: Fixed top-left toggle button (`Menu` icon, `aria-expanded`) + slide-out drawer with primary links, `Apps` section (`PROJECTS`), and bottom `ThemeToggle`.
  - `ThemeToggle.tsx`: Toggles light/dark theme (`aria-label="Toggle theme"`, live announcement, currently missing `aria-pressed`).
  - `Footer.tsx` & `FooterYear.tsx`: 3-column footer (`VIDYA`, `Apps`, `Connect`). **Launch blocker found:** `Connect` contains personal `mailto:anmolsrivastav93@gmail.com` and lacks `/privacy`, `/terms`, `/contact`.
  - `EchofyMiniPlayer.tsx`: Persistent floating playback controller when a Sangeet track is loaded.
  - Home showcase components: `Reveal.tsx`, `BrainModule.tsx`, `GiniPreview.tsx`, `TypeInLaunchBanner.tsx`, `AppsFeatureShowcase.tsx`, `ProjectCard.tsx`, `ProjectVision.tsx`.

---

## 5. Third-Party Scripts, Client Storage & Device APIs

- **Third-Party Scripts & External Services:**
  - No third-party analytics, tag managers, or ad scripts installed.
  - Sangeet (`EchofyPlayerProvider.tsx`) loads the external YouTube IFrame Player API (`https://www.youtube.com/iframe_api`) client-side for audio playback, while server routes query `music.youtube.com/youtubei/v1`. External album/track artwork uses raw `<img>` elements without fallback handlers (`@next/next/no-img-element` warnings on `EchofyApp.tsx` and `EchofyMiniPlayer.tsx`).
- **Browser Storage (`localStorage` / `sessionStorage`):**
  - Theme: `vidya-theme` (`localStorage`)
  - GINI: `vidya-gini-uid-v1`, `vidya-gini-facts-v1` (`localStorage`), `vidya-gini-local-token-v1` (`sessionStorage`)
  - TYPE.IN: `type-in:notes:v1`, `type-in:settings:v1` (`localStorage`)
  - Sangeet: `echofy-liked-v1`, `echofy-history-v1`, `echofy-volume-v1` (`localStorage`)
  - PLANNER: `vidya-planner-v1` (`localStorage`)
  - CALCULATOR: `vidya-calculator-last` (`localStorage`)
  - VIDYA × SPACE: `vidya-space-discoveries-v1` (`localStorage`)
- **Device Capabilities:**
  - Camera: `CameraCapture.tsx` in CALCULATOR calls `navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false })` and processes cropped images locally via `tesseract.js` OCR (images are not uploaded).
  - Audio synthesis: TYPE.IN (`soundEngine.ts`) and SPACE (`audio.ts`) use client-side Web `AudioContext` synthesis (no microphone input).

---

## 6. Metadata & Baseline Gaps Identified

- Global `metadata` in `app/layout.tsx` sets `openGraph.title`, `openGraph.description`, `openGraph.type`, and `openGraph.locale` (`en_IN`) without `metadataBase`, `alternates.canonical`, `openGraph.images`, `openGraph.url`, or `twitter` (`summary_large_image`).
- Sub-routes override only `title` and `description` without `openGraph` or `twitter` overrides, causing identical OG metadata across all routes.
- Only `app/icon.svg` exists; missing `public/favicon.ico`, `180x180` Apple touch icon, web app manifest, and 1200x630 per-route Open Graph PNG images.
- Missing routes / error boundaries: no `/privacy`, `/terms`, `/contact`, custom `app/not-found.tsx`, `app/error.tsx`, or `app/global-error.tsx`, and no global browser offline notice or skip-to-content link.
