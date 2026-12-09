import type { Metadata } from "next";
import GiniChat from "@/components/GiniChat";
import { buildPageMetadata } from "@/lib/metadata";

export const metadata: Metadata = buildPageMetadata({
  title: "GINI — Local AI Assistant | VIDYA",
  description:
    "Ask GINI anything with local memory, document search, and offline exact arithmetic. Runs locally or falls back gracefully without setup.",
  path: "/gini",
  ogImage: "/og/gini.png",
  ogAlt: "GINI — VIDYA local AI assistant preview",
});

export default function GiniPage() {
  return <GiniChat />;
}
