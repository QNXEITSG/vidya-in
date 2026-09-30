import type { Metadata } from "next";
import Cosmos from "@/components/cosmos/Cosmos";

export const metadata: Metadata = {
  title: "VIDYA × SPACE — Explore the Cosmos",
  description:
    "An interactive journey through the solar system, black holes, and galaxies — every scene clickable, every fact real.",
};

export default function SpacePage() {
  return <Cosmos />;
}
