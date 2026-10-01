import type { Metadata } from "next";
import EchofyApp from "@/components/echofy/EchofyApp";

export const metadata: Metadata = {
  title: "ECHOFY — Audio Intelligence",
  description:
    "VIDYA's music home page — stream from YouTube Music with a full player: search, albums, playlists, a queue, and background playback across the whole site. No ads, no keys, no interruptions.",
};

export default function EchofyPage() {
  return <EchofyApp />;
}
