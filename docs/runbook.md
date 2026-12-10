# VIDYA Operations & Deployment Runbook

## 1. Environments & Deployment

VIDYA runs on **Vercel** connected to `Vidya-Inc/vidya-in`:

- **Preview Deployments:** Created automatically for branches/PRs (`vercel deploy`). Never promote previews directly without running the smoke check.
- **Production Deployment:** Deployed strictly from verified commits on `main` (`vercel deploy --prod` or Vercel Git integration on `main`).

### Pre-Deploy Verification Commands

```bash
npm ci
npm run lint
npm run typecheck
npm run test:coverage
npm run audit --audit-level=high   # zero high/critical allowed
npm run build
npm run analyze
npm run test:e2e
```

### Post-Deploy Smoke Check

```bash
node scripts/smoke.mjs https://vidyainc.vercel.app
node scripts/lhci.mjs https://vidyainc.vercel.app
```

Verify output shows `PASS: 13 routes + /api/health + sitemap + robots OK` and security headers (`Strict-Transport-Security`, `Content-Security-Policy`, `X-Content-Type-Options: nosniff`).

---

## 2. Environment Variables (Vercel Dashboard)

Configure these in **Vercel Project -> Settings -> Environment Variables**:

| Variable | Scope | Required | Purpose |
| --- | --- | --- | --- |
| `SITE_URL` | Prod / Preview | Recommended | Canonical origin (`https://vidyainc.vercel.app` or future custom domain) |
| `NEXT_PUBLIC_SITE_URL` | Prod / Preview | Recommended | Public metadata / sitemap / JSON-LD base URL |
| `CONTACT_WEBHOOK_URL` | Production | Optional | Webhook relay receiving validated `/api/contact` submissions |
| `GROQ_API_KEY` | Server | Optional | AI backend key for `/api/plan` & `/api/ask-bioforge` (both fall back offline if unset) |
| `GROQ_MODEL` | Server | Optional | Model override for `/api/plan` & `/api/ask-bioforge` |
| `GINI_SERVER_URL` | Local / Self-hosted | Optional | FastAPI GINI server URL (defaults to `http://127.0.0.1:8000`) |
| `NEXT_PUBLIC_ANALYTICS_ENDPOINT` | Prod | Optional | Cookieless analytics ingestion URL (no-op when blank) |
| `NEXT_PUBLIC_ERROR_ENDPOINT` | Prod | Optional | Privacy-scrubbed client error tracker URL (no-op when blank) |

---

## 3. Instant Rollback Procedure

If a production release exhibits elevated `5xx` errors, broken routes, CSP console violations, or severe performance regression:

1. Open **Vercel Dashboard -> VIDYA Project -> Deployments**.
2. Locate the last verified healthy `Production` deployment (`Ready`).
3. Click **`...` -> `Promote to Production`** (takes `< 5 seconds` globally with zero rebuild).
4. Alternatively via Vercel CLI:
   ```bash
   vercel ls
   vercel promote <previous-deployment-url>
   ```
5. Verify rollback immediately:
   ```bash
   node scripts/smoke.mjs https://vidyainc.vercel.app
   ```

---

## 4. Health Checks & Incident Response

| Signal | Diagnostic | Action |
| --- | --- | --- |
| `/api/health` returns non-200 | Check Vercel Function Logs (`vercel logs vidyainc.vercel.app`) | Validate env vars (`lib/env.ts` checks at boot); rollback if build regression |
| `/contact` returning 502/429 | Rate limit triggered (`> 5 / 10m` per IP) or webhook relay timeout | Verify `CONTACT_WEBHOOK_URL` health; form degrades safely without losing validation |
| CSP blocking external YouTube or fonts | Check browser DevTools Console `Content-Security-Policy` report | Verify `vercel.json` `frame-src`/`img-src`/`connect-src` directives before shipping |
| Service Worker stale shell cached | Bump `CACHE_NAME` in `public/sw.js` (e.g. `vidya-v1.0.1`) | Users see automatic `"New version available — Reload"` toast on next load |
| Suspected secret leak | Run secret scan on git history + `.next/static` | Rotate key immediately in Vercel & provider dashboard; redeploy cleanly |

## 5. Escalation & Security Contact

- Public Contact Form: <https://vidyainc.vercel.app/contact>
- Security Advisories: [`SECURITY.md`](../SECURITY.md) / <https://github.com/Vidya-Inc/vidya-in/security/advisories/new>
