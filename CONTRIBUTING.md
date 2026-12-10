# Contributing to VIDYA

Thank you for helping improve **VIDYA**. Please follow the workflow below so code quality, accessibility, security, and performance budgets stay green on every pull request.

## Local Workflow

1. Create a focused feature or fix branch from `main` (`git checkout -b feat/short-name`).
2. Keep changes small and aligned with existing modules:
   - Put reusable controls in `components/ui/` rather than duplicating button/input/dialog code.
   - Drive route lists, navigation, badges, and copy from `data/`.
   - Never expose secrets with `NEXT_PUBLIC_` prefixes and never render untrusted HTML via `dangerouslySetInnerHTML` or `innerHTML`.
3. Before opening a pull request, run:
   ```bash
   npm run lint
   npm run typecheck
   npm run test:coverage
   npm run build
   npm run test:e2e
   ```
4. Document any new runtime environment variable in `.env.example` and `lib/env.ts`.

## Coding & Accessibility Standards

- **TypeScript:** Strict mode (`"strict": true`) — avoid `any`.
- **Linting & Formatting:** Follow `.prettierrc` (`2` spaces, double quotes, trailing commas). No `console.log` statements in application source.
- **Accessibility:** Target WCAG 2.2 AA (`4.5:1` body text contrast, `>= 44x44 px` touch targets on mobile, full keyboard navigation, `prefers-reduced-motion` support, zero serious/critical `axe-core` findings in light or dark themes).
- **Performance:** Dynamically import heavy libraries (`three`, `gsap`, `mathjs`/`nerdamer`, canvas exporters, `tesseract.js`) and keep initial route transfer JS under `170 KB` gzip.

## Recommended GitHub Branch Protection (`main`)

Configure `Settings -> Branches -> Branch protection rules` for `main` with:

- Require a pull request before merging (at least 1 approving review).
- Require conversation resolution before merging.
- **Require status checks to pass before merging** (select all CI checks from `.github/workflows/ci.yml`):
  - `Lint, Typecheck, Unit, Audit & Build`
  - `E2E & Accessibility (chromium)`
  - `E2E & Accessibility (mobile-chromium)`
  - `E2E & Accessibility (firefox)`
  - `E2E & Accessibility (webkit)`
  - `Smoke & Lighthouse Budgets`
- Restrict force pushes and deletions on `main`.
