import type { Metadata } from "next";
import TypeInApp from "@/components/type-in/TypeInApp";
import { buildPageMetadata } from "@/lib/metadata";

export const metadata: Metadata = buildPageMetadata({
  title: "TYPE.IN — Tactile Typewriter Studio | VIDYA",
  description:
    "A calm mechanical typewriter & poetry studio with live carriage motion, synthesized sound, paper tints, and 2x JPG card export.",
  path: "/type-in",
  ogImage: "/og/type-in.png",
  ogAlt: "TYPE.IN mechanical typewriter studio preview",
});

export default function TypeInPage() {
  return <TypeInApp />;
}
