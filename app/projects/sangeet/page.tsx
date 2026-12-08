import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProjectVision from "@/components/ProjectVision";
import { getProject } from "@/lib/projects";

export const metadata: Metadata = {
  title: "Sangeet — Audio Intelligence",
  description:
    "VIDYA's music project — a full streaming player with Start a Jam and background playback.",
};

export default function SangeetProjectPage() {
  const project = getProject("sangeet");
  if (!project) notFound();
  return <ProjectVision project={project} />;
}
