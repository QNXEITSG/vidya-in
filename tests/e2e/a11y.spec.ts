import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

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
  "/design",
];

for (const theme of ["light", "dark"] as const) {
  test.describe(`axe accessibility audit (${theme}) @a11y`, () => {
    for (const route of ROUTES) {
      test(`has zero serious or critical violations on ${route} in ${theme} theme`, async ({
        page,
      }) => {
        await page.addInitScript((t) => {
          window.localStorage.setItem("vidya_theme", t);
        }, theme);

        await page.goto(route, { waitUntil: "domcontentloaded" });
        await expect(page.locator("main h1").first()).toBeVisible();

        const results = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
          .analyze();

        const seriousOrCritical = results.violations.filter(
          (v) => v.impact === "serious" || v.impact === "critical",
        );

        expect(
          seriousOrCritical,
          `Violations on ${route} (${theme}): ${JSON.stringify(
            seriousOrCritical.map((v) => ({
              id: v.id,
              impact: v.impact,
              nodes: v.nodes.slice(0, 2).map((n) => n.html),
            })),
          )}`,
        ).toEqual([]);
      });
    }
  });
}
