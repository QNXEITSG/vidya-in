import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProjectVision from "@/components/ProjectVision";
import { getProject } from "@/lib/projects";

export const metadata: Metadata = {
  title: "PLANNER — Strategic Planning",
  description: "Strategic planning and goal decomposition system.",
};

export default function PlannerPage() {
  const project = getProject("planner");
  if (!project) notFound();
  return <ProjectVision project={project} />;
}
