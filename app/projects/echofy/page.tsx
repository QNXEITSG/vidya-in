import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProjectVision from "@/components/ProjectVision";
import { getProject } from "@/lib/projects";

export const metadata: Metadata = {
  title: "Echofy — Audio Intelligence",
  description: "VIDYA's music project — a full streaming player and the Echofy Android app.",
};

export default function EchofyProjectPage() {
  const project = getProject("echofy");
  if (!project) notFound();
  return <ProjectVision project={project} />;
}
