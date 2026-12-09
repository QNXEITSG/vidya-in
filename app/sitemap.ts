import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/metadata";

const ROUTES = [
  "/",
  "/gini",
  "/space",
  "/lab",
  "/type-in",
  "/sangeet",
  "/bio-forge",
  "/planner",
  "/calculator",
  "/projects/type-in",
  "/projects/sangeet",
  "/projects/bio-forge",
  "/projects/planner",
  "/projects/calculator",
  "/privacy",
  "/terms",
  "/contact",
];

export default function sitemap(): MetadataRoute.Sitemap {
  return ROUTES.map((route) => ({
    url: route === "/" ? `${SITE_URL}/` : `${SITE_URL}${route}`,
    changeFrequency: route === "/" ? "weekly" : "monthly",
    priority: route === "/" ? 1 : 0.7,
  }));
}
