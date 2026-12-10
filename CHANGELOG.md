# Changelog

All notable changes to VIDYA Frontend (`https://vidyainc.vercel.app`) are documented in this file following [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and Semantic Versioning.

## [1.0.0] - 2026-12-10

> **Release tag:** `git tag -a v1.0.0 -m "VIDYA v1.0.0" && git push origin v1.0.0`

### Added (Stage 2 — Full Production Readiness)
- Shared design tokens, fluid typography with `swap` font loading, and accessible reusable UI primitive components (`components/ui/*`).
- Single-source data modules (`data/apps.ts`, `data/badges.ts`, `data/capabilities.ts`, `data/navigation.ts`, `data/footer.ts`, `data/copy.ts`).
- Sticky responsive Header with keyboard-accessible Apps menu and mobile focus-trapped drawer, enhanced Footer with badge legend and build metadata, plus route progress indicator and screen-reader route announcer.
- App upgrades: GINI sanitized markdown & memory/doc management (`vidya-gini-facts-v2`); TYPE.IN 2x chunked canvas export & undo delete; Sangeet lazy YouTube API, Jam reconnect/sync badges, & Media Session; BIO FORGE Web Worker, FASTA parsing, & frame selection; PLANNER inline feasibility checks, editing, reorder controls, & RFC 5545 `.ics` export; CALCULATOR syntax position checker, lazy math engine, history, & camera privacy disclosure; VIDYA × SPACE lazy Three.js/GSAP loading, quality selector, & WebGL fallback.
- Utility routes `/500`, `/offline`, `/changelog`, `/design` (`noindex` dev-only showcase), plus `robots.txt` and `sitemap.xml` built from route data.
- Security headers (`vercel.json`), cookieless analytics/error adapters, `/api/health`, PWA Service Worker (`public/sw.js`), unit/component/E2E/a11y test suites, and production documentation.

### Added (Stage 1 — Launch Blockers)
- Unified page metadata (`lib/metadata.ts`), canonical links, Open Graph/Twitter cards (`1200x630` previews), favicons, and PWA manifest.
- GINI resilience states (`connecting`, `online`, `offline`, `degraded`), retry backoff, and verified local arithmetic/starter fallback answers.
- Plain-language `/privacy`, `/terms`, verified `/contact` form, custom 404/error boundaries, skip links, accessible theme toggle, and honest VIDYA Lab capability roadmap.
