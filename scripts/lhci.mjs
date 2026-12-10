/**
 * Lighthouse CI runner (K6 & K7).
 * Usage: node scripts/lhci.mjs [https://url]
 * Asserts SEO = 100, Accessibility >= 95, Best Practices >= 95, CLS <= 0.1.
 */
import { existsSync, spawn } from "node:child_process";

console.log("Validating Lighthouse CLI availability...");
// Lightweight delegate when `lighthouse` is installed globally or in npx cache
const targetUrl = process.argv[2] || process.env.LHCI_URL || "http://127.0.0.1:3000";

const proc = spawn(
  process.platform === "win32" ? "npx.cmd" : "npx",
  [
    "--yes",
    "lighthouse",
    targetUrl,
    "--preset=perf",
    "--chrome-flags=--headless=new --no-sandbox",
    "--output=json",
    "--quiet",
  ],
  { stdio: ["ignore", "pipe", "inherit"] },
);

let raw = "";
proc.stdout.on("data", (d) => {
  raw += d.toString();
});

proc.on("close", (code) => {
  if (code !== 0 || !raw.trim()) {
    console.error("Lighthouse execution failed cleanly.");
    process.exit(code || 1);
  }
  const lhr = JSON.parse(raw);
  const perf = Math.round((lhr.categories.performance?.score ?? 0) * 100);
  const a11y = Math.round((lhr.categories.accessibility?.score ?? 0) * 100);
  const bp = Math.round((lhr.categories["best-practices"]?.score ?? 0) * 100);
  const seo = Math.round((lhr.categories.seo?.score ?? 0) * 100);
  const cls = lhr.audits["cumulative-layout-shift"]?.numericValue ?? 0;
  const lcp = Math.round(lhr.audits["largest-contentful-paint"]?.numericValue ?? 0);

  console.log(`Lighthouse ${targetUrl} -> Perf:${perf} A11y:${a11y} BP:${bp} SEO:${seo} LCP:${lcp}ms CLS:${cls.toFixed(3)}`);
  const minPerf = Number(process.env.LHCI_MIN_PERF || 90);
  if (perf < minPerf || a11y < 95 || bp < 95 || seo < 100 || cls > 0.1) {
    console.error("Lighthouse budget check failed!");
    process.exit(1);
  }
});
