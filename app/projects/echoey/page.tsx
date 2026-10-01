import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProjectVision from "@/components/ProjectVision";
import { getProject } from "@/lib/projects";

export const metadata: Metadata = {
  title: "Echofy — Audio Intelligence",
  description: "Understanding sound, voice, and music — an intelligence that listens.",
};

export default function EchoeyPage() {
  const project = getProject("echoey");
  if (!project) notFound();
  return <ProjectVision project={project} />;
}
