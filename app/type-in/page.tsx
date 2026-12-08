import type { Metadata } from "next";
import TypeInApp from "@/components/type-in/TypeInApp";

export const metadata: Metadata = {
  title: "TYPE.IN — Tactile Typewriter",
  description:
    "A tactile typewriter & poetry studio by VIDYA — live carriage mechanics, synthesized sound, desk lamp spotlight, paper tints, and 2x JPG card export.",
};

export default function TypeInPage() {
  return <TypeInApp />;
}
