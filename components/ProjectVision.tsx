import Link from "next/link";
import Footer from "@/components/Footer";
import type { Project } from "@/lib/projects";

/**
 * Shared layout for the individual project vision pages
 * (/projects/echoey, /projects/bio-forge, /projects/planner,
 * /projects/calculator).
 */
export default function ProjectVision({ project }: { project: Project }) {
  return (
    <>
      <div className={`relative h-40 w-full ${project.header}`}>
        <span className="absolute left-6 top-6 rounded-full bg-cream px-3 py-1.5 text-[11px] font-bold tracking-wide text-charcoal">
          VISION PREVIEW
        </span>
      </div>
      <section className="px-6 py-14 md:px-12">
        <div className="mx-auto max-w-prose">
          <Link
            href="/space"
            className="text-sm text-text-s transition-colors duration-150 hover:text-sage"
          >
            ← All projects
          </Link>
          <h1 className="mt-6 text-3xl font-bold text-charcoal md:text-4xl">
            {project.name}
          </h1>
          <p className="mt-2 text-sm font-semibold uppercase tracking-[0.08em] text-sage">
            {project.tagline}
          </p>
          {project.vision.map((para, i) => (
            <p key={i} className="mt-5 leading-relaxed text-text-s">
              {para}
            </p>
          ))}
          <div className="mt-10 flex flex-wrap gap-3">
            <Link href="/gini" className="btn-primary">
              Open GINI →
            </Link>
            <Link href="/space" className="btn-secondary">
              Explore all projects
            </Link>
          </div>
        </div>
      </section>
      <Footer />
    </>
  );
}
