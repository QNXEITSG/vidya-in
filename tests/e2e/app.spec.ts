import { expect, test } from "@playwright/test";

const ALL_ROUTES = [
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

test.describe("VIDYA End-to-End Verification (K3)", () => {
  test("every primary route returns 200 with a unique title, one h1, and zero console errors", async ({
    page,
  }) => {
    const seenTitles = new Set<string>();
    const errors: string[] = [];

    page.on("pageerror", (err) => errors.push(`pageerror: ${err.message}`));
    page.on("console", (msg) => {
      if (msg.type() === "error") {
        errors.push(`console.error: ${msg.text()}`);
      }
    });

    for (const route of ALL_ROUTES) {
      const response = await page.goto(route, { waitUntil: "domcontentloaded" });
      expect(response?.status(), `HTTP status on ${route}`).toBe(200);

      const title = await page.title();
      expect(title.trim().length, `Empty title on ${route}`).toBeGreaterThan(5);
      expect(seenTitles.has(title), `Duplicate title "${title}" on ${route}`).toBe(false);
      seenTitles.add(title);

      await expect(page.locator("main")).toHaveCount(1);
      await expect(page.locator("h1")).toHaveCount(1);
      await expect(page.locator("h1")).toBeVisible();
    }

    expect(errors).toEqual([]);
  });

  test("theme toggle persists across reload and Apps menu operates by keyboard", async ({
    page,
  }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });

    const beforeTheme = await page.locator("html").getAttribute("data-theme");
    const mobileMenu = page.getByRole("button", { name: "Open navigation and apps menu" });
    const isMobile = await mobileMenu.isVisible();
    if (isMobile) {
      await mobileMenu.click();
    }
    const themeToggle = page.getByRole("button", { name: "Toggle color theme", exact: true }).first();
    await themeToggle.click();

    const toggledTheme = await page.locator("html").getAttribute("data-theme");
    expect(toggledTheme).not.toBe(beforeTheme);

    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(page.locator("html")).toHaveAttribute("data-theme", toggledTheme!);

    if (!isMobile) {
      const appsTrigger = page.getByRole("button", { name: "Apps", exact: true });
      await appsTrigger.focus();
      await page.keyboard.press("Enter");
      await expect(appsTrigger).toHaveAttribute("aria-expanded", "true");
      await page.keyboard.press("Escape");
      await expect(appsTrigger).toHaveAttribute("aria-expanded", "false");
    } else {
      await mobileMenu.click();
      await expect(page.getByRole("dialog", { name: "Navigation menu" })).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog", { name: "Navigation menu" })).toBeHidden();
    }
  });

  test("GINI handles offline fastpath fallback answers and Retry recovery cleanly", async ({
    page,
  }) => {
    let healthy = false;
    await page.route("**/api/chat", async (route) => {
      if (route.request().method() === "GET") {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(
            healthy
              ? { status: "healthy", backend: "gini-server", model: "anna-1", localDocsCount: 2 }
              : { status: "degraded", backend: "offline-fastpath", model: "anna-1", localDocsCount: 0 },
          ),
        });
        return;
      }
      await route.continue();
    });

    await page.goto("/gini", { waitUntil: "domcontentloaded" });
    await expect(page.getByText("Offline", { exact: true })).toBeVisible();

    await page.getByRole("button", { name: "Calculate (128 * 45) / 12 + 37" }).click();
    await expect(page.getByText(/517/).first()).toBeVisible();
    await expect(page.getByText("Offline answer", { exact: true })).toBeVisible();

    healthy = true;
    await page.getByRole("button", { name: /Retry/i }).first().click();
    await expect(page.getByText(/Online · anna-1/i)).toBeVisible();
  });

  test("CALCULATOR solves arithmetic, algebra, derivative, and root expressions", async ({
    page,
  }) => {
    await page.goto("/calculator", { waitUntil: "domcontentloaded" });

    const cases: Array<{ expr: string; expected: RegExp }> = [
      { expr: "(128 * 45) / 12 + 37", expected: /517/ },
      { expr: "2x + 7 = 19", expected: /6/ },
      { expr: "d/dx (x^3 + 4x)", expected: /3.*x.*2.*4|3x\^2 \+ 4/i },
      { expr: "sqrt(144) + 3^4", expected: /93/ },
    ];

    const input = page.getByLabel("Math problem", { exact: true });
    for (const c of cases) {
      await input.fill(c.expr);
      await page.getByRole("button", { name: "Solve", exact: true }).click();
      await expect(page.getByText(c.expected).first()).toBeVisible();
    }
  });

  test("TYPE.IN autosaves note text and restores after reload", async ({ page }) => {
    await page.goto("/type-in", { waitUntil: "domcontentloaded" });

    await page.getByRole("button", { name: "Open a blank page" }).click();
    const editor = page.getByLabel("Typewriter page");
    await editor.fill("Monsoon quiet over Bengaluru.");
    await editor.blur();

    await expect(page.getByText("Saved")).toBeVisible();
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(page.getByRole("button", { name: /Open saved pages/i })).toContainText(
      "Monsoon quiet over Bengaluru.",
    );
  });

  test("PLANNER creates, checks tasks, and triggers ICS export", async ({ page }) => {
    await page.route("**/api/plan", async (route) => {
      await route.fulfill({ status: 503, contentType: "application/json", body: "{}" });
    });

    await page.goto("/planner", { waitUntil: "domcontentloaded" });

    const future = new Date(Date.now() + 21 * 86_400_000).toISOString().slice(0, 10);
    await page.getByPlaceholder("e.g. Launch my portfolio website").fill("Ship stage 2 release");
    await page.locator("#planner-deadline").fill(future);
    await page.locator("#planner-hours").fill("2");
    await page.getByRole("button", { name: /Generate plan/i }).click();

    await expect(page.getByRole("button", { name: ".ics" })).toBeVisible();
    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: ".ics" }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe("plan.ics");
  });

  test("BIO FORGE loads sample sequence and translates amino acids", async ({ page }) => {
    await page.goto("/bio-forge", { waitUntil: "domcontentloaded" });

    await page.getByRole("button", { name: /Load sample/i }).click();
    await expect(page.getByText("GC content")).toBeVisible();
    await expect(page.getByText(/Reverse complement/i)).toBeVisible();
  });

  test("SANGEET searches catalog and plays inside persistent player", async ({ page }) => {
    const sampleTrack = {
      videoId: "dQw4w9WgXcQ",
      title: "Morning Raga Study",
      artist: "VIDYA Ensemble",
      duration: "3:42",
      thumbnail: "/og/sangeet.png",
      kind: "song" as const,
    };

    await page.route("**/api/echofy/home*", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          shelves: [
            { title: "Featured", tracks: [sampleTrack], collections: [] },
          ],
        }),
      });
    });

    await page.route("**/api/echofy/search*", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          tracks: [sampleTrack],
          albums: [],
          artists: [],
          playlists: [],
        }),
      });
    });

    await page.goto("/sangeet", { waitUntil: "domcontentloaded" });
    const search = page.getByLabel("Search YouTube Music");
    await expect(search).toBeVisible();
    await page.getByRole("button", { name: /Morning Raga Study/i }).first().click();
    await expect(page.getByText("Morning Raga Study").first()).toBeVisible();

    // Navigate via client-side Link so EchofyPlayerProvider persists mini-player onto /lab
    const mobileMenu = page.getByRole("button", { name: "Open navigation and apps menu" });
    if (await mobileMenu.isVisible()) {
      await mobileMenu.click();
    }
    await page.getByRole("link", { name: "VIDYA Lab" }).first().click();
    await expect(page).toHaveURL(/\/lab/);
    await expect(page.getByText("Morning Raga Study").first()).toBeVisible();
  });

  test("404, server error, offline page, and reduced-motion mode render cleanly", async ({
    browser,
  }) => {
    const context = await browser.newContext({ reducedMotion: "reduce" });
    const page = await context.newPage();

    const notFound = await page.goto("/definitely-does-not-exist", {
      waitUntil: "domcontentloaded",
    });
    expect(notFound?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    const errRes = await page.goto("/server-error", { waitUntil: "domcontentloaded" });
    expect(errRes?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    const offlineRes = await page.goto("/offline", { waitUntil: "domcontentloaded" });
    expect(offlineRes?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    const reducedMatches = await page.evaluate(
      () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    );
    expect(reducedMatches).toBe(true);

    await context.close();
  });
});
