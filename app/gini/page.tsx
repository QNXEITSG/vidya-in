import type { Metadata } from "next";
import GiniChat from "@/components/GiniChat";

export const metadata: Metadata = {
  title: "GINI — Intelligence Interface",
  description:
    "GINI is VIDYA's intelligence interface. Ask anything — VIDYA understands, reasons, plans, and answers with verified steps.",
};

export default function GiniPage() {
  return <GiniChat />;
}
