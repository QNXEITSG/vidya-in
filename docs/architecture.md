# VIDYA Frontend Architecture

## System Diagram

```mermaid
flowchart TB
  User["Visitor Browser (Light/Dark + SW Cache)"] --> Vercel["Vercel Edge & Headers (CSP / HSTS / Permissions-Policy)"]
  Vercel --> Shell["RootLayout (SideNav, ThemeProvider, ToastProvider, OfflineBanner, EchofyMiniPlayer)"]
  Shell --> StaticRoutes["Static Pages: /, /lab, /privacy, /terms, /changelog, /offline, /500"]
  Shell --> DynamicIslands["Interactive Islands: /gini, /type-in, /sangeet, /bio-forge, /planner, /calculator, /space"]
  DynamicIslands --> Workers["On-Device Workers & Compute: BIO FORGE Worker, Math Engine, Tesseract OCR, Canvas 2x Export"]
  DynamicIslands --> Storage["Versioned Local Storage (vidya-*-v2)"]
  Shell --> SW["Service Worker (/sw.js): App Shell Precache + Network-First HTML -> /offline"]
  DynamicIslands --> APIRoutes["Next.js Route Handlers (/api/*)"]
  APIRoutes --> Health["/api/health"]
  APIRoutes --> GiniProxy["/api/chat -> Local anna-1 / FastAPI Server (127.0.0.1:8000) or Offline Fallback"]
  APIRoutes --> ContactRelay["/api/contact -> Rate Limiter -> Optional CONTACT_WEBHOOK_URL"]
  APIRoutes --> JamStore["/api/echofy/jam/[code] (SSE + Ephemeral 6-Digit Room Store)"]
```

## Route Structure (`app/`)

- **Primary Apps:** `/`, `/gini`, `/type-in`, `/sangeet`, `/bio-forge`, `/planner`, `/calculator`, `/space`, `/lab`
- **Project Overviews:** `/projects/<slug>` (`bio-forge`, `calculator`, `echofy`, `planner`, `sangeet`, `type-in`)
- **Trust & Utility:** `/privacy`, `/terms`, `/contact`, `/changelog`, `/offline`, `/server-error` (plus rewrite `/500 -> /server-error`), `/_not-found`
- **Dev Reference:** `/design` (`noindex`, `robots.txt` disallowed)
- **SEO Endpoints:** `/sitemap.xml` (`app/sitemap.ts`), `/robots.txt` (`app/robots.ts`), `/manifest.webmanifest` (`app/manifest.ts`), `/icon.svg`

## Data Flow & Privacy Boundaries

1. **Pure Data Layer (`data/`):** `apps.ts`, `badges.ts`, `capabilities.ts`, `changelog.ts`, `copy.ts`, `footer.ts`, `navigation.ts` form the single source of truth across navigation, Home, Lab, sitemap, JSON-LD, and SEO metadata.
2. **GINI Local-First Resilience (`components/GiniChat.tsx`, `lib/gini/`):**
   - On page mount, probes `/api/chat` (`8s` timeout, `2s -> 4s -> 8s` backoff retries). Never probes `127.0.0.1:8000` automatically on initial page load to avoid noisy console connection-refused errors when visitors don't run a local server.
   - Falls back smoothly to **Offline** mode with starter Q&A and verified exact arithmetic (`tryMath`), marking every fallback reply **Offline answer**.
   - Local memory (`vidya-gini-facts-v2`) migrates cleanly from v1 keys and includes a confirmed **"Delete my data"** flow.
3. **Sangeet Player & Jam Sync (`components/echofy/`):**
   - `EchofyPlayerProvider` mounts globally in `RootLayout` for continuous mini-player playback across routes, but defers loading `youtube.com/iframe_api` until the user opens `/sangeet` or triggers Play/Jam.
   - Jam rooms (`max 4` participants per `6`-digit code) sync host timestamps over Server-Sent Events (`/api/echofy/jam/[code]`) with exponential backoff reconnect (`Reconnecting…` / `Syncing…`).
4. **Heavy Client Libraries (Code-Split):**
   - `/space`: `SpaceCanvas` (`three` + `@react-three/fiber` + `gsap`) dynamically imported after interactive mount.
   - `/calculator`: `lib/calculator/engine.ts` (`mathjs` + `nerdamer`) and `CameraCapture.tsx` (`tesseract.js`) loaded on demand.
   - `/type-in`: Canvas `2x JPG` renderer loaded lazily on Download/Share.
   - `/bio-forge`: FASTA/DNA/RNA/Protein parsing runs in an isolated Web Worker (`lib/bioforge/worker.ts`).
5. **Service Worker (`public/sw.js`):**
   - Versioned cache `vidya-v1.0.0` precaches offline-capable tools (`/`, `/offline`, `/type-in`, `/calculator`, `/bio-forge`, `/planner`, `/lab`, `/privacy`, `/terms`, `/changelog`) and serves `/offline` cleanly when HTML navigation fails offline.
   - Prompts users with a non-intrusive toast (`"New version available"` + `Reload`) when a waiting worker activates.
