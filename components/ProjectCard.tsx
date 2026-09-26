import Link from "next/link";
import type { Project } from "@/lib/projects";

/**
 * Project vision card — white card, pastel header block, VISION PREVIEW
 * badge (never "COMING SOON"), hover lift.
 */
export default function ProjectCard({ project }: { project: Project }) {
  return (
    <div className="flex min-h-[200px] flex-col overflow-hidden rounded-xl border border-brdr bg-card shadow-[0_2px_8px_rgba(0,0,0,0.06),0_1px_2px_rgba(0,0,0,0.04)] transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-[0_10px_24px_rgba(0,0,0,0.10)]">
      <div className={`relative h-20 shrink-0 ${project.header}`}>
        <span className="absolute left-3 top-3 rounded-full bg-cream px-2.5 py-1 text-[11px] font-bold tracking-wide text-charcoal">
          VISION PREVIEW
        </span>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="text-base font-bold text-charcoal">{project.name}</h3>
        <p className="mt-0.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-sage">
          {project.tagline}
        </p>
        <p className="mt-2 line-clamp-3 text-[13px] leading-snug text-text-s">
          {project.description}
        </p>
        <Link
          href={`/projects/${project.slug}`}
          className="mb-1 mt-4 inline-flex h-9 w-full items-center justify-center rounded-full bg-sage text-sm font-semibold text-white transition-colors duration-150 hover:bg-sage-dk"
        >
          Explore Vision →
        </Link>
      </div>
    </div>
  );
}
