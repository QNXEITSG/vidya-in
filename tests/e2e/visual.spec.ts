import { expect, test } from "@playwright/test";

const VISUAL_ROUTES = [
  { slug: "home", path: "/" },
  { slug: "gini", path: "/gini" },
  { slug: "calculator", path: "/calculator" },
  { slug: "type-in", path: "/type-in" },
  { slug: "design", path: "/design" },
];

for (const theme of ["light", "dark"] as const) {
  for (const vp of [
    { name: "360", width: 360, height: 800 },
    { name: "1280", width: 1280, height: 800 },
  ]) {
    test.describe(`visual & responsive layout verification (${theme} @ ${vp.name}px) @visual`, () => {
      for (const route of VISUAL_ROUTES) {
        test(`${route.slug} renders without horizontal overflow or broken images`, async ({
          page,
        }) => {
          await page.setViewportSize({ width: vp.width, height: vp.height });
          await page.addInitScript((t) => {
            window.localStorage.setItem("vidya_theme", t);
          }, theme);

          await page.goto(route.path, { waitUntil: "networkidle" });
          await expect(page.locator("main h1").first()).toBeVisible();

          const metrics = await page.evaluate(() => {
            const overflow =
              document.documentElement.scrollWidth - window.innerWidth;
            const brokenImages = Array.from(document.images)
              .filter((img) => img.complete && img.naturalWidth === 0)
              .map((img) => img.src);
            return { overflow, brokenImages };
          });

          expect(metrics.overflow, `Horizontal overflow on ${route.path}`).toBeLessThanOrEqual(
            1,
          );
          expect(metrics.brokenImages).toEqual([]);

          if (process.env.PW_VISUAL_SNAPSHOTS === "1") {
            await expect(page).toHaveScreenshot(`${route.slug}-${theme}-${vp.name}.png`, {
              fullPage: false,
              maxDiffPixelRatio: 0.04,
            });
          }
        });
      }
    });
  }
}
