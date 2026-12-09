import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProjectVision from "@/components/ProjectVision";
import { getProject } from "@/lib/projects";
import { buildPageMetadata } from "@/lib/metadata";

export const metadata: Metadata = buildPageMetadata({
  title: "PLANNER Overview — App Details | VIDYA",
  description:
    "Overview of PLANNER, VIDYA's structured milestone and goal decomposition tool saved locally in your browser.",
  path: "/projects/planner",
  ogImage: "/og/projects-planner.png",
  ogAlt: "PLANNER project overview preview",
});

export default function PlannerPage() {
  const project = getProject("planner");
  if (!project) notFound();
  return <ProjectVision project={project} />;
}
