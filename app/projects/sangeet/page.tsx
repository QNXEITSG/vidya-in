import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProjectVision from "@/components/ProjectVision";
import { getProject } from "@/lib/projects";
import { buildPageMetadata } from "@/lib/metadata";

export const metadata: Metadata = buildPageMetadata({
  title: "Sangeet Overview — App Details | VIDYA",
  description:
    "Overview of Sangeet, VIDYA's calm audio streaming player with background playback and synchronized Jam rooms.",
  path: "/projects/sangeet",
  ogImage: "/og/projects-sangeet.png",
  ogAlt: "Sangeet project overview preview",
});

export default function SangeetProjectPage() {
  const project = getProject("sangeet");
  if (!project) notFound();
  return <ProjectVision project={project} />;
}
