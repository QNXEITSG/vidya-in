import type { Metadata } from "next";
import Footer from "@/components/Footer";
import ProjectCard from "@/components/ProjectCard";
import Reveal from "@/components/Reveal";
import { PROJECTS } from "@/lib/projects";

export const metadata: Metadata = {
  title: "VIDYA × SPACE — Projects & Experiments",
  description:
    "Projects and experiments in the VIDYA ecosystem: ECHOEY, BIO FORGE, PLANNER, CALCULATOR.",
};

export default function SpacePage() {
  return (
    <>
      <section className="px-6 py-16 md:px-12 md:py-20">
        <Reveal className="mx-auto max-w-content">
          <h1 className="text-3xl font-bold text-charcoal md:text-4xl">
            VIDYA × SPACE
          </h1>
          <p className="mt-2 text-base text-text-s">
            Projects &amp; Experiments in the VIDYA Ecosystem
          </p>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {PROJECTS.map((p) => (
              <ProjectCard key={p.slug} project={p} />
            ))}
          </div>
        </Reveal>
      </section>
      <Footer />
    </>
  );
}
