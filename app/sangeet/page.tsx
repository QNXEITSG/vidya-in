import type { Metadata } from "next";
import EchofyApp from "@/components/echofy/EchofyApp";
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
  return <EchofyApp />;
}
