/**
 * VIDYA Post-Deploy Smoke Script (Stage 2 · L5)
 * Usage: node scripts/smoke.mjs [https://vidyainc.vercel.app]
 */

const baseUrl = (process.argv[2] || process.env.SMOKE_BASE_URL || "http://127.0.0.1:3000").replace(
  /\/+$/,
  "",
);

const ROUTES = [
  "/",
  "/gini",
  "/calculator",
  "/type-in",
  "/sangeet",
  "/bio-forge",
  "/planner",
  "/space",
  "/lab",
  "/privacy",
  "/terms",
  "/contact",
  "/changelog",
];

function fail(msg) {
  console.error(`[smoke] FAIL: ${msg}`);
  process.exitCode = 1;
}

async function run() {
  console.log(`[smoke] Checking ${baseUrl} ...`);
  const seenTitles = new Set();

  for (const route of ROUTES) {
    const url = `${baseUrl}${route}`;
    const res = await fetch(url, { redirect: "follow" });
    if (res.status !== 200) {
      fail(`${route} returned HTTP ${res.status}`);
      continue;
    }

    const html = await res.text();
    const titleMatch = html.match(/<title>([^<]+)<\/title>/i);
    if (!titleMatch || !titleMatch[1].trim()) {
      fail(`${route} is missing a <title>`);
    } else {
      const t = titleMatch[1].trim();
      if (seenTitles.has(t)) {
        fail(`${route} shares duplicate title "${t}"`);
      }
      seenTitles.add(t);
    }

    const canonMatch = html.match(/<link rel="canonical" href="([^"]+)"/i);
    if (!canonMatch) {
      fail(`${route} is missing <link rel="canonical">`);
    }

    const nosniff = res.headers.get("x-content-type-options");
    if (nosniff !== "nosniff") {
      fail(`${route} missing X-Content-Type-Options: nosniff`);
    }
    const refPolicy = res.headers.get("referrer-policy");
    if (!refPolicy) {
      fail(`${route} missing Referrer-Policy header`);
    }
    if (baseUrl.startsWith("https://")) {
      if (!res.headers.get("strict-transport-security")) {
        fail(`${route} missing Strict-Transport-Security on HTTPS`);
      }
      if (!res.headers.get("content-security-policy")) {
        fail(`${route} missing Content-Security-Policy on HTTPS`);
      }
    }
  }

  // Health endpoint
  const healthRes = await fetch(`${baseUrl}/api/health`);
  if (healthRes.status !== 200) {
    fail(`/api/health returned ${healthRes.status}`);
  } else {
    const healthJson = await healthRes.json().catch(() => null);
    if (!healthJson?.ok || !healthJson?.version) {
      fail(`/api/health invalid payload: ${JSON.stringify(healthJson)}`);
    }
  }

  // Sitemap & Robots
  const sitemapRes = await fetch(`${baseUrl}/sitemap.xml`);
  if (sitemapRes.status !== 200) {
    fail(`/sitemap.xml returned ${sitemapRes.status}`);
  } else {
    const xml = await sitemapRes.text();
    if (!xml.includes("<urlset") || !xml.includes("/gini")) {
      fail(`/sitemap.xml missing expected entries`);
    }
  }

  const robotsRes = await fetch(`${baseUrl}/robots.txt`);
  if (robotsRes.status !== 200) {
    fail(`/robots.txt returned ${robotsRes.status}`);
  } else {
    const txt = await robotsRes.text();
    if (!/Sitemap:\s*https?:\/\//i.test(txt)) {
      fail(`/robots.txt missing Sitemap directive`);
    }
  }

  if (process.exitCode && process.exitCode !== 0) {
    throw new Error("Smoke checks failed.");
  }
  console.log(`[smoke] PASS: ${ROUTES.length} routes + /api/health + sitemap + robots OK.`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
