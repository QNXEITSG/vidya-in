import type { Metadata } from "next";
import EchofyApp from "@/components/echofy/EchofyApp";
import JsonLd from "@/components/JsonLd";
import { buildBreadcrumbJsonLd, buildWebAppJsonLd } from "@/lib/jsonld";
import { buildPageMetadata } from "@/lib/metadata";

export const metadata: Metadata = buildPageMetadata({
  title: "Sangeet — Music & Shared Jam Rooms | VIDYA",
  description:
    "Stream music distraction-free with a persistent player, playlists, search, and 6-digit Start a Jam synchronized listening rooms.",
  path: "/sangeet",
  ogImage: "/og/sangeet.png",
  ogAlt: "Sangeet audio streaming and Jam rooms preview",
});

export default function SangeetPage() {
  return (
    <>
      <JsonLd
        data={[
          buildWebAppJsonLd({
            name: "Sangeet",
            description:
              "Music player with persistent queues, search, and 6-digit synchronized Jam rooms.",
            path: "/sangeet",
            applicationCategory: "MultimediaApplication",
          }),
          buildBreadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Sangeet", path: "/sangeet" },
          ]),
        ]}
      />
      <EchofyApp />
    </>
  );
}
