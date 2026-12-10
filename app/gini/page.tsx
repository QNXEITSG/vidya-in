import type { Metadata } from "next";
import GiniChat from "@/components/GiniChat";
import JsonLd from "@/components/JsonLd";
import { buildBreadcrumbJsonLd, buildWebAppJsonLd } from "@/lib/jsonld";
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
  return (
    <>
      <JsonLd
        data={[
          buildWebAppJsonLd({
            name: "GINI — Local AI Assistant",
            description:
              "Ask GINI anything with local memory, document search, and offline exact arithmetic.",
            path: "/gini",
            applicationCategory: "ProductivityApplication",
          }),
          buildBreadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "GINI", path: "/gini" },
          ]),
        ]}
      />
      <GiniChat />
    </>
  );
}
