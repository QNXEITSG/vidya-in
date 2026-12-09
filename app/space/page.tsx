import type { Metadata } from "next";
import Cosmos from "@/components/cosmos/Cosmos";
import { buildPageMetadata } from "@/lib/metadata";

export const metadata: Metadata = buildPageMetadata({
  title: "VIDYA × SPACE — Interactive Cosmos Journey",
  description:
    "Travel from the Solar System through black holes, galaxies, and NASA/ISRO space missions in an interactive 3D cosmos experience.",
  path: "/space",
  ogImage: "/og/space.png",
  ogAlt: "VIDYA × SPACE interactive 3D cosmos journey preview",
});

export default function SpacePage() {
  return <Cosmos />;
}
