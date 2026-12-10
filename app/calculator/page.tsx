import type { Metadata } from "next";
import CalculatorApp from "@/components/calculator/CalculatorApp";
import JsonLd from "@/components/JsonLd";
import { buildBreadcrumbJsonLd, buildWebAppJsonLd } from "@/lib/jsonld";
import { buildPageMetadata } from "@/lib/metadata";

export const metadata: Metadata = buildPageMetadata({
  title: "CALCULATOR — Step-by-Step Math & OCR | VIDYA",
  description:
    "Step-by-step arithmetic, equations, derivatives, integrals, and on-device camera OCR math recognition computed right in your browser.",
  path: "/calculator",
  ogImage: "/og/calculator.png",
  ogAlt: "CALCULATOR step-by-step math and camera OCR preview",
});

export default function CalculatorPage() {
  return (
    <>
      <JsonLd
        data={[
          buildWebAppJsonLd({
            name: "CALCULATOR",
            description:
              "Step-by-step arithmetic, algebraic equations, calculus, and on-device camera OCR math solver.",
            path: "/calculator",
            applicationCategory: "EducationalApplication",
          }),
          buildBreadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "CALCULATOR", path: "/calculator" },
          ]),
        ]}
      />
      <CalculatorApp />
    </>
  );
}
