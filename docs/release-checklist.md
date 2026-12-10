# VIDYA Release Checklist

Complete every item before promoting a release to production (`vidyainc.vercel.app`).

## 1. Pre-Merge Verification

- [ ] `npm run lint` passes with **0 errors and 0 warnings**.
- [ ] `npm run typecheck` passes cleanly (`strict: true`).
- [ ] `npm run test:coverage` passes with core logic modules >= 80% coverage.
- [ ] `npm audit --audit-level=high` reports **0 high/critical vulnerabilities**.
- [ ] `npm run build` succeeds and `npm run analyze` confirms no bloated initial chunks (`< 170 KB` gzip budget per route).
- [ ] `npm run test:e2e` and `npm run test:a11y` pass (`0` serious/critical `axe-core` findings across light & dark themes).
- [ ] Zero `TODO`, `FIXME`, personal emails, or debug `console.log` calls in source/HTML output.
- [ ] `CHANGELOG.md` updated with release notes and version date.

## 2. Preview Deployment Verification

- [ ] Deploy preview (`vercel deploy`) and note preview URL.
- [ ] Run `node scripts/smoke.mjs <preview-url>` (all routes `200`, unique titles, canonical URLs, security headers, `sitemap.xml`, `robots.txt`, `/api/health`).
- [ ] Run mobile Lighthouse against `<preview-url>` (`Perf >= 90`, `A11y >= 95`, `BP >= 95`, `SEO = 100`, `CLS <= 0.1`, `LCP <= 2.5s`).
- [ ] Spot-check browser console on preview for zero CSP/network/CORS errors.

## 3. Production Tagging & Release

- [ ] Merge approved PR to `main`.
- [ ] Tag release cleanly:
  ```bash
  git checkout main
  git pull origin main
  git tag -a v1.0.0 -m "VIDYA v1.0.0 — Production Readiness"
  git push origin v1.0.0
  ```
- [ ] Verify production smoke script: `node scripts/smoke.mjs https://vidyainc.vercel.app`.

## 4. Custom Domain Migration Guide (`L6`)

`vidyainc.vercel.app` is currently a Vercel-managed subdomain. When migrating to a custom apex domain (e.g. `vidya.in` / `www.vidya.in`):

1. **Vercel Domains:** Add both apex (`vidya.in`) and `www` in Vercel Project Settings -> Domains; set `vidyainc.vercel.app` and `www` as 308 Permanent Redirects to the canonical apex.
2. **DNS Records:** Configure apex `A` (`76.76.21.21`) / `CNAME` (`cname.vercel-dns.com`) records per Vercel verification prompt and wait for TLS certificate issuance.
3. **Environment Variables:** Update `SITE_URL` and `NEXT_PUBLIC_SITE_URL` in Vercel Environment Variables to `https://<custom-domain>` (triggers canonical URLs, `og:url`, `sitemap.xml`, `robots.txt`, JSON-LD `Organization.url`, and `SECURITY.txt` origin updates automatically).
4. **Re-deploy & Re-verify:** Trigger a fresh production build so static HTML bakes the updated canonical origin, then run `node scripts/smoke.mjs https://<custom-domain>` and re-test share cards in WhatsApp, LinkedIn, and X debuggers.
