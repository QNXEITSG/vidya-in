import type { Metadata } from "next";
import Cosmos from "@/components/cosmos/Cosmos";
import JsonLd from "@/components/JsonLd";
import { buildBreadcrumbJsonLd, buildWebAppJsonLd } from "@/lib/jsonld";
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
  return (
    <>
      <JsonLd
        data={[
          buildWebAppJsonLd({
            name: "VIDYA × SPACE",
            description:
              "Interactive journey from Earth orbit across planets, black holes, galaxies, and NASA/ISRO missions.",
            path: "/space",
            applicationCategory: "EducationalApplication",
          }),
          buildBreadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "VIDYA × SPACE", path: "/space" },
          ]),
        ]}
      />
      <Cosmos />
    </>
  );
}
