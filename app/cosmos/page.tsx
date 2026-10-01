import type { Metadata } from "next";
import CosmosExplorer from "@/components/CosmosExplorer";

export const metadata: Metadata = {
  title: { absolute: "VIDYA × SPACE — Cosmos" },
  description:
    "A journey through planets, black holes, and galaxies — click anything that moves. VIDYA's interactive cosmos explorer.",
};

export default function CosmosPage() {
  return <CosmosExplorer />;
}
