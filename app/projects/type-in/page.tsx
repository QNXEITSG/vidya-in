import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProjectVision from "@/components/ProjectVision";
import { getProject } from "@/lib/projects";

export const metadata: Metadata = {
  title: "TYPE.IN — Tactile Typewriter",
  description:
    "A tactile typewriter and poetry studio with carriage mechanics, desk lamp spotlight, custom inks, and JPG card export.",
};

export default function TypeInProjectPage() {
  const project = getProject("type-in");
  if (!project) notFound();
  return <ProjectVision project={project} />;
}
