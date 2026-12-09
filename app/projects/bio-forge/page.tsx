import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProjectVision from "@/components/ProjectVision";
import { getProject } from "@/lib/projects";
import { buildPageMetadata } from "@/lib/metadata";

export const metadata: Metadata = buildPageMetadata({
  title: "BIO FORGE Overview — App Details | VIDYA",
  description:
    "Overview of BIO FORGE, VIDYA's sequence analysis workbench for DNA, RNA, proteins, and learning-only biology Q&A.",
  path: "/projects/bio-forge",
  ogImage: "/og/projects-bio-forge.png",
  ogAlt: "BIO FORGE project overview preview",
});

export default function BioForgePage() {
  const project = getProject("bio-forge");
  if (!project) notFound();
  return <ProjectVision project={project} />;
}
