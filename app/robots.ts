import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/metadata";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/design", "/404", "/500", "/server-error", "/offline"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
