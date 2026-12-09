import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/metadata";
import { APPS } from "@/data/apps";
import { UTILITY_NAV_ROUTES } from "@/data/navigation";

/**
 * Generated strictly from data/apps.ts and data/navigation.ts.
 * Excludes noindex routes (/design, /404, /500, /offline).
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const appRoutes = APPS.flatMap((app) =>
    app.projectHref ? [app.href, app.projectHref] : [app.href],
  );
  const routes = Array.from(
    new Set(["/", "/lab", ...appRoutes, ...UTILITY_NAV_ROUTES]),
  );

  return routes.map((route) => ({
    url: route === "/" ? `${SITE_URL}/` : `${SITE_URL}${route}`,
    changeFrequency: route === "/" ? "weekly" : "monthly",
    priority: route === "/" ? 1 : 0.7,
  }));
}
