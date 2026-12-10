import type { Metadata } from "next";

export const SITE_URL = (
  process.env.SITE_URL ||
  process.env.NEXT_PUBLIC_SITE_URL ||
  "https://vidyainc.vercel.app"
).replace(/\/+$/, "");

export function resolveCanonicalUrl(path: string): string {
  const normalizedPath = path === "/" ? "/" : path.startsWith("/") ? path : `/${path}`;
  return normalizedPath === "/" ? `${SITE_URL}/` : `${SITE_URL}${normalizedPath}`;
}

export type PageMetadataInput = {
  title: string;
  description: string;
  path: string;
  ogImage: string;
  ogAlt: string;
};

/**
 * Shared metadata builder for every VIDYA route.
 * Keeps canonicals, Open Graph, Twitter summary_large_image cards, and
 * title/description lengths consistent across all pages.
 */
export function buildPageMetadata({
  title,
  description,
  path,
  ogImage,
  ogAlt,
}: PageMetadataInput): Metadata {
  const normalizedPath = path === "/" ? "/" : path.startsWith("/") ? path : `/${path}`;
  const canonicalUrl =
    normalizedPath === "/" ? `${SITE_URL}/` : `${SITE_URL}${normalizedPath}`;

  return {
    metadataBase: new URL(SITE_URL),
    title: { absolute: title },
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      type: "website",
      locale: "en_IN",
      siteName: "VIDYA",
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: ogAlt,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [
        {
          url: ogImage,
          alt: ogAlt,
        },
      ],
    },
  };
}
