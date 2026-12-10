# SEO & Share Metadata Verification (`docs/seo.md`)

## Domain & Canonical Strategy (`F1`)
- Single environment variable `SITE_URL` (with fallback to `NEXT_PUBLIC_SITE_URL` -> `https://vidyainc.vercel.app`) controls canonical links, `og:url`, `sitemap.xml`, `robots.txt`, and Schema.org JSON-LD (`lib/metadata.ts`, `lib/jsonld.ts`).
- Consistent trailing-slash policy (`trailingSlash: false` in `next.config.mjs`): `/` canonicalizes cleanly to `${SITE_URL}/`, and every sub-route canonicalizes without a trailing slash (`${SITE_URL}/route`).

## Sitemap & Robots (`F2`)
- `app/sitemap.ts` generates `/sitemap.xml` programmatically from `data/apps.ts` and `data/navigation.ts`, excluding `noindex` routes (`/design`, `/404`, `/500`, `/server-error`, `/offline`).
- `app/robots.ts` allows crawling across public routes, disallows `/api/`, `/design`, `/404`, `/500`, `/server-error`, and `/offline`, and advertises `Sitemap: ${SITE_URL}/sitemap.xml`.

## Structured Data JSON-LD (`F3`)
- `/` (`app/page.tsx`): `Organization` schema (`name: "VIDYA"`, `url`, `logo: icon.svg`, `sameAs`: GitHub repo + Instagram).
- `/gini`, `/type-in`, `/sangeet`, `/bio-forge`, `/planner`, `/calculator`, `/space`: `WebApplication` schema + `BreadcrumbList` schema (`Home -> App`).
- `/lab`, `/privacy`, `/terms`, `/contact`, `/changelog`, `/projects/*`: `BreadcrumbList` schema.

## Open Graph & Twitter Previews (`F4`)
All 17 static preview PNGs under `public/og/` (`1200×630` aspect) range from **41.5 KB to 61.3 KB** (well under the `300 KB` budget):
- `home.png` (61.3 KB), `lab.png` (54.5 KB), `space.png` (52.7 KB), `projects-type-in.png` (51.0 KB), `projects-sangeet.png` (51.0 KB), `projects-bio-forge.png` (50.6 KB), `privacy.png` (50.4 KB), `bio-forge.png` (50.0 KB), `projects-planner.png` (49.6 KB), `terms.png` (49.1 KB), `calculator.png` (48.9 KB), `sangeet.png` (46.8 KB), `type-in.png` (46.1 KB), `planner.png` (45.9 KB), `contact.png` (45.1 KB), `gini.png` (41.5 KB).

### Manual Rich Results & Share Debugger Verification
- Automated smoke checks verify JSON-LD script syntax, canonical URLs, `og:image`, and HTTP 200 across the live Vercel preview deployment.
- Live social share preview scraping in WhatsApp, LinkedIn, and X card validators, plus Google Rich Results validation on the live public URL, are listed in `MANUAL CHECKS` inside `docs/stage-2.md`.
