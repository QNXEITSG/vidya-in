import type { Metadata } from "next";
import BioForgeApp from "@/components/bioforge/BioForgeApp";

export const metadata: Metadata = {
  title: "BIO FORGE — Biology & Life",
  description:
    "Instant DNA, RNA and protein sequence tools — base counts, GC content, reverse complement, transcription and translation — plus a learning-only biology Q&A. A project by VIDYA.",
};

export default function BioForgePage() {
  return <BioForgeApp />;
}
