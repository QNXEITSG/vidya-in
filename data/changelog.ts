export type ChangelogEntry = {
  version: string;
  date: string;
  title: string;
  summary: string;
  changes: string[];
};

export const CHANGELOG_ENTRIES: ChangelogEntry[] = [
  {
    version: "1.0.0",
    date: "2026-12-09",
    title: "Stage 2 — Full Production Readiness",
    summary:
      "Unified design tokens, shared UI primitives, badge system, accessibility hardening, Web Workers, PWA offline shell, security headers, observability adapters, and test suites.",
    changes: [
      "Unified design tokens across light, dark, high-contrast, forced-colors, and print stylesheets.",
      "Upgraded Home, GINI, TYPE.IN, Sangeet, BIO FORGE, PLANNER, CALCULATOR, SPACE, and Lab with complete loading, empty, error, offline, and keyboard workflows.",
      "Added service worker (/offline), Web Workers for BIO FORGE & TYPE.IN JPG export, CSP & security headers, JSON-LD, Playwright/axe tests, and release documentation.",
    ],
  },
  {
    version: "0.9.0",
    date: "2026-12-09",
    title: "Stage 1 — Launch Blockers Resolved",
    summary:
      "Per-route metadata & 1200x630 Open Graph cards, GINI resilient state machine, trust pages, contact API, and error boundaries.",
    changes: [
      "Added unique titles, canonicals, OG/Twitter large-image cards, favicon suite, web manifest, and robots.txt.",
      "Hardened GINI with connecting/online/offline/degraded states, 8s health backoff retries, Stop button, and Delete my data.",
      "Created /privacy, /terms, /contact (removing personal Gmail from footer), branded 404, error boundaries, and global offline notice.",
    ],
  },
  {
    version: "0.8.0",
    date: "2026-12-08",
    title: "VIDYA × SPACE Interactive Cosmos & TYPE.IN Launch",
    summary:
      "Continuous 3D cosmic voyage on /space and tactile TYPE.IN typewriter studio.",
    changes: [
      "Shipped interactive Three.js + GSAP Solar System, Black Holes, Galaxies, Missions, and Finale experiences.",
      "Launched TYPE.IN with spring carriage mechanics, Desk Lamp spotlight, Web Audio synthesis, and 2x JPG export.",
    ],
  },
];
