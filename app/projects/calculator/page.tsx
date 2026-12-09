import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProjectVision from "@/components/ProjectVision";
import LastCalculation from "@/components/calculator/LastCalculation";
import { getProject } from "@/lib/projects";
import { buildPageMetadata } from "@/lib/metadata";

export const metadata: Metadata = buildPageMetadata({
  title: "CALCULATOR Overview — App Details | VIDYA",
  description:
    "Overview of CALCULATOR, VIDYA's step-by-step symbolic mathematics solver and private in-browser camera OCR tool.",
  path: "/projects/calculator",
  ogImage: "/og/projects-calculator.png",
  ogAlt: "CALCULATOR project overview preview",
});

export default function CalculatorProjectPage() {
  const project = getProject("calculator");
  if (!project) notFound();
  return (
    <ProjectVision project={project}>
      <LastCalculation />
    </ProjectVision>
  );
}
