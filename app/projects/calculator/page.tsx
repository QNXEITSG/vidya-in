import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProjectVision from "@/components/ProjectVision";
import LastCalculation from "@/components/calculator/LastCalculation";
import { getProject } from "@/lib/projects";

export const metadata: Metadata = {
  title: "CALCULATOR — Math Reasoning",
  description: "Mathematical reasoning and symbolic computation engine.",
};

export default function CalculatorProjectPage() {
  const project = getProject("calculator");
  if (!project) notFound();
  return (
    <ProjectVision project={project}>
      <LastCalculation />
    </ProjectVision>
  );
}
