import type { Metadata } from "next";
import EchofyApp from "@/components/echofy/EchofyApp";

export const metadata: Metadata = {
  title: "SANGEET — Audio Intelligence",
  description:
    "VIDYA's music home page — stream from YouTube Music with a full player, Start a Jam listening rooms, search, albums, playlists, and background playback across the whole site.",
};

export default function SangeetPage() {
  return <EchofyApp />;
}
