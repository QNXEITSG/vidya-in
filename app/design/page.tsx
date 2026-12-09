import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Footer from "@/components/Footer";
import DesignShowcase from "@/components/DesignShowcase";
import { buildPageMetadata } from "@/lib/metadata";

export const metadata: Metadata = {
  ...buildPageMetadata({
    title: "Design System Reference — VIDYA",
    description: "Internal style reference for VIDYA tokens and shared components.",
    path: "/design",
    ogImage: "/og/home.png",
    ogAlt: "VIDYA Design Reference",
  }),
  robots: {
    index: false,
    follow: false,
  },
};

export default function DesignPage() {
  // Disabled in Vercel production deploys; available in local dev/preview & verification.
  const isProdDeploy =
    process.env.VERCEL_ENV === "production" ||
    (process.env.NODE_ENV === "production" &&
      process.env.VERCEL === "1" &&
      process.env.VERCEL_ENV !== "preview");

  if (isProdDeploy) {
    notFound();
  }

  return (
    <>
      <DesignShowcase />
      <Footer />
    </>
  );
}
