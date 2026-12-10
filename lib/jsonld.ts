import { SITE_URL, resolveCanonicalUrl } from "@/lib/metadata";
import { INSTAGRAM_URL, REPO_URL } from "@/data/footer";

export function buildOrganizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "VIDYA",
    url: `${SITE_URL}/`,
    logo: `${SITE_URL}/icon.svg`,
    description:
      "Independent software studio in India building local AI, creative authoring tools, and educational web applications.",
    sameAs: [REPO_URL, INSTAGRAM_URL],
  };
}

export function buildWebAppJsonLd(options: {
  name: string;
  description: string;
  path: string;
  applicationCategory?: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: options.name,
    url: resolveCanonicalUrl(options.path),
    description: options.description,
    applicationCategory: options.applicationCategory || "UtilitiesApplication",
    operatingSystem: "Any",
    isAccessibleForFree: true,
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "INR",
    },
    publisher: {
      "@type": "Organization",
      name: "VIDYA",
      url: `${SITE_URL}/`,
    },
  };
}

export function buildBreadcrumbJsonLd(
  items: Array<{ name: string; path: string }>,
) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: resolveCanonicalUrl(item.path),
    })),
  };
}
