# Bundle Report (`docs/bundle.md`)

Measured from `next build` output (gzipped First Load JS as reported by Next.js 14.2.35).

## Budget Target
- Initial JS per route: **< 170 KB** gzip (`SPACE` 3D engine and `CALCULATOR` CAS/OCR deferred via `next/dynamic` & async `import()`).

## Before vs After Optimization

| Route | Baseline Behavior (Stage 1) | Stage 2 First Load JS | Optimization Applied |
| :--- | :--- | :--- | :--- |
| `/` | Prefetched `/space` & `/calculator`, eagerly loaded 1.93 MB YouTube IFrame API on mount | **100 kB** | `prefetch={false}` on nav/grid links; YouTube API deferred strictly to `/sangeet` or Play/Jam; `LazyTypeInSpecimen` uses IntersectionObserver |
| `/gini` | Loaded alongside YouTube IFrame API | **114 kB** | YouTube API deferred; custom lightweight markdown parser |
| `/calculator` | Eagerly imported `mathjs`, `nerdamer`, `tesseract.js` | **94.6 kB** | `mathjs` + `nerdamer` loaded via `import("@/lib/calculator/engine")` on solve/focus; `CameraCapture` + `tesseract.js` lazy via `next/dynamic` |
| `/bio-forge` | Main-thread compute + YouTube API | **94.9 kB** | Sequence engine offloaded to Web Worker (`lib/bioforge/worker.ts`) |
| `/planner` | Bundled with YouTube API | **96.9 kB** | Clean split; pure ICS serializer (`< 2 KB`) |
| `/sangeet` | Eager YouTube API on every route | **106 kB** | YouTube IFrame API loaded on demand when `/sangeet` mounts |
| `/space` | `343 kB` (bundled `three` + `@react-three/fiber` via `MissionsOverlay -> Missions3D`) | **110 kB** | Moved `computeMissionStage` to pure `sections.ts`; Three.js + GSAP load lazily on interaction/idle (`-68%` initial JS!) |
| `/type-in` | `162 kB` (all views, `framer-motion` + JPG export upfront) | **100 kB** | Dynamically split `EditorView`, `StudioView`, `exportCard.ts`, and replaced initial view transitions with CSS (`-38%` initial JS!) |
| `/lab`, `/privacy`, `/terms`, `/contact`, `/changelog`, `/offline`, `/server-error` | Shared shell + YouTube API | **97 – 99.8 kB** | Static generation (`○`), zero heavy client libs |

**Shared chunk across all routes**: `88 kB` (`chunks/2117` + `chunks/fd9d1056` + runtime). Every route on VIDYA now boots well below the `170 KB` initial JS budget.
