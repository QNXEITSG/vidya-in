import type { Metadata } from "next";
import BioForgeApp from "@/components/bioforge/BioForgeApp";
import JsonLd from "@/components/JsonLd";
import { buildBreadcrumbJsonLd, buildWebAppJsonLd } from "@/lib/jsonld";
import { buildPageMetadata } from "@/lib/metadata";

export const metadata: Metadata = buildPageMetadata({
  title: "BIO FORGE — Sequence Workbench | VIDYA",
  description:
    "Instant DNA, RNA & protein sequence analysis — base counts, GC content, reverse complement, translation, and biology learning Q&A.",
  path: "/bio-forge",
  ogImage: "/og/bio-forge.png",
  ogAlt: "BIO FORGE DNA, RNA and protein workbench preview",
});

export default function BioForgePage() {
  return (
    <>
      <JsonLd
        data={[
          buildWebAppJsonLd({
            name: "BIO FORGE",
            description:
              "Browser Web Worker bioinformatics workbench for DNA, RNA, and protein sequences.",
            path: "/bio-forge",
            applicationCategory: "EducationalApplication",
          }),
          buildBreadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "BIO FORGE", path: "/bio-forge" },
          ]),
        ]}
      />
      <BioForgeApp />
    </>
  );
}
