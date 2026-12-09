import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProjectVision from "@/components/ProjectVision";
import { getProject } from "@/lib/projects";
import { buildPageMetadata } from "@/lib/metadata";

export const metadata: Metadata = buildPageMetadata({
  title: "TYPE.IN Overview — App Details | VIDYA",
  description:
    "Overview of TYPE.IN, VIDYA's tactile mechanical typewriter and poetry studio with carriage sound and 2x JPG card export.",
  path: "/projects/type-in",
  ogImage: "/og/projects-type-in.png",
  ogAlt: "TYPE.IN project overview preview",
});

export default function TypeInProjectPage() {
  const project = getProject("type-in");
  if (!project) notFound();
  return <ProjectVision project={project} />;
}
