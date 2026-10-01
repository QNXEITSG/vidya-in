import type { Metadata } from "next";
import CalculatorApp from "@/components/calculator/CalculatorApp";

export const metadata: Metadata = {
  title: "CALCULATOR — Math Reasoning",
  description:
    "Step-by-step math: arithmetic, percentages, equations, derivatives, integrals and combinations — computed by a real math engine, every step checkable.",
};

export default function CalculatorPage() {
  return <CalculatorApp />;
}
