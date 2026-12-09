# VIDYA Frontend — Stage 0 Baseline Metrics & Checks

Measured on branch `stage-1` (`5188ec8` baseline) against `next start -p 3105` (Node `v26.14.0`, Edge `headless=new`, Lighthouse `13.7.0`, `axe-core`, mobile viewport `390x844`).

---

## 1. Build, Type-Check, Lint & Test Baseline

| Check | Command | Result | Notes |
|---|---|---|---|
| Install state | Existing `package-lock.json` / `node_modules` | Clean | No new packages added to `package.json` |
| Type-check | `npx.cmd tsc --noEmit` | Pass (exit 0) | 0 errors |
| Lint | `npm.cmd run lint` | Pass (0 errors) | 7 pre-existing `@next/next/no-img-element` warnings (`EchofyApp.tsx` lines 109, 161, 222, 816, 1179, 1316; `EchofyMiniPlayer.tsx` line 78) |
| Production build | `npm.cmd run build` | Pass (exit 0) | All 20 baseline routes compiled; Shared First Load JS `87.7 kB` |
| Unit tests | `npx.cmd vitest run` | Pass (exit 0) | 6 test files, 82 tests passed (`16.70s`; emits Vite CJS config loader notice on `vitest.config.ts`) |

---

## 2. Mobile Lighthouse Baseline (`--form-factor=mobile`)

| Route | Perf | A11y | BP | SEO | LCP | CLS | TBT | JS Transfer (KB) | JS Resource (KB) | Notes |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| `/` | 68 | 96 | 96 | 91 | 1.6 s | 0 | 3,790 ms | 1856.4 | 6263.9 | Failed SEO audit: `robots-txt` (`robots.txt is not valid`) |
| `/gini` | 66 | 100 | 92 | 100 | 2.8 s | 0.001 | 3,570 ms | 1856.3 | 6263.9 | |
| `/calculator` | 36 | 100 | 96 | 100 | 9.8 s | 0 | 10,420 ms | 1605.6 | 5262.5 | Heavy math + OCR bundle |
| `/type-in` | 65 | 91 | 96 | 100 | 2.9 s | 0 | 13,040 ms | 1856.5 | 6263.9 | |
| `/space` | 68 | 100 | 96 | 100 | 1.4 s | 0 | 5,890 ms | 1620.3 | 5305.6 | |
| `/lab` | 47 | 98 | 96 | 100 | 6.4 s | 0 | 5,230 ms | 1834.2 | 6209.8 | |

---

## 3. Baseline `axe-core` Accessibility Counts (Mobile `390x844`)

| Route | Rule Violations | Critical | Serious | Moderate | Minor | Total Nodes | Primary Rules Flagged |
|---|---:|---:|---:|---:|---:|---:|---|
| `/` | 1 | 0 | 6 | 0 | 0 | 6 | `color-contrast` (app feature selector badges) |
| `/gini` | 1 | 0 | 0 | 1 | 0 | 1 | `page-has-heading-one` |
| `/calculator` | 1 | 0 | 0 | 1 | 0 | 1 | `page-has-heading-one` |
| `/type-in` | 2 | 0 | 2 | 0 | 0 | 2 | `aria-hidden-focus`, `color-contrast` |
| `/space` | 0 | 0 | 0 | 0 | 0 | 0 | None |
| `/lab` | 1 | 0 | 0 | 1 | 0 | 1 | `heading-order` (`h4` in Footer following `h2`) |
