import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProjectVision from "@/components/ProjectVision";
import { getProject } from "@/lib/projects";

export const metadata: Metadata = {
  title: "BIO FORGE — Biology & Life",
  description: "A biology and life-sciences intelligence module.",
};

export default function BioForgePage() {
  const project = getProject("bio-forge");
  if (!project) notFound();
  return <ProjectVision project={project} />;
}
