import type { Metadata } from "next";
import GiniChat from "@/components/GiniChat";

export const metadata: Metadata = {
  title: "GINI — Intelligence Interface",
  description:
    "GINI is VIDYA's AI assistant. Ask anything — no accounts, no setup, just conversation.",
};

export default function GiniPage() {
  return <GiniChat />;
}
