import { describe, expect, it } from "vitest";
import { buildPageMetadata, resolveCanonicalUrl, SITE_URL } from "./metadata";

describe("metadata helper", () => {
  it("normalizes canonical URLs cleanly relative to SITE_URL", () => {
    expect(SITE_URL).toMatch(/^https?:\/\//);
    expect(resolveCanonicalUrl("/")).toBe(`${SITE_URL}/`);
    expect(resolveCanonicalUrl("/gini")).toBe(`${SITE_URL}/gini`);
    expect(resolveCanonicalUrl("privacy")).toBe(`${SITE_URL}/privacy`);
  });

  it("builds complete OG and summary_large_image Twitter metadata", () => {
    const meta = buildPageMetadata({
      title: "GINI — Local AI Workspace | VIDYA",
      description: "Private local assistant built on anna-1 with memory and offline math.",
      path: "/gini",
      ogImage: "/og/gini.png",
      ogAlt: "GINI preview card",
    });

    expect(meta.title).toEqual({ absolute: "GINI — Local AI Workspace | VIDYA" });
    expect(meta.description?.length).toBeLessThanOrEqual(160);
    expect(meta.alternates?.canonical).toBe(`${SITE_URL}/gini`);
    expect(meta.openGraph).toMatchObject({
      title: "GINI — Local AI Workspace | VIDYA",
      url: `${SITE_URL}/gini`,
      locale: "en_IN",
      siteName: "VIDYA",
    });
    expect(meta.twitter).toMatchObject({
      card: "summary_large_image",
      title: "GINI — Local AI Workspace | VIDYA",
    });
  });
});
