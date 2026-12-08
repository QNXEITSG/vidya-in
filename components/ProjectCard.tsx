import Link from "next/link";
import type { Project } from "@/lib/projects";

const STATUS_LABEL: Record<Project["status"], string> = {
  live: "LIVE",
  beta: "BETA",
  "in-development": "IN DEVELOPMENT",
  "new-launch": "NEW LAUNCH",
};

/**
 * Project card — white card, pastel header block, status badge, hover lift.
 * If the project has a working app (appUrl), the card links straight to it;
 * otherwise it links to the details page.
 */
export default function ProjectCard({ project }: { project: Project }) {
  const appHref = project.appUrl;
  const external = !!appHref && appHref.startsWith("http");
  const href = appHref ?? `/projects/${project.slug}`;
  const ctaLabel = appHref ? `Open ${project.name} →` : "Explore Project →";
  return (
    <div className="flex min-h-[200px] flex-col overflow-hidden rounded-xl border border-brdr bg-card shadow-[0_2px_8px_rgba(0,0,0,0.06),0_1px_2px_rgba(0,0,0,0.04)] transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-[0_10px_24px_rgba(0,0,0,0.10)]">
      <div className={`relative h-20 shrink-0 ${project.header}`}>
        <span
          className={`absolute left-3 top-3 rounded-full px-2.5 py-1 text-[11px] font-bold tracking-wide ${
            project.status === "new-launch"
              ? "bg-saffron text-white shadow-sm"
              : "bg-cream text-charcoal"
          }`}
        >
          {STATUS_LABEL[project.status]}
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
        {external ? (
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="mb-1 mt-auto inline-flex min-h-9 w-full items-center justify-center whitespace-nowrap rounded-full bg-sage px-3 py-1.5 text-[13px] font-semibold text-white transition-colors duration-150 hover:bg-sage-dk"
          >
            {ctaLabel}
          </a>
        ) : (
          <Link
            href={href}
            className="mb-1 mt-auto inline-flex min-h-9 w-full items-center justify-center whitespace-nowrap rounded-full bg-sage px-3 py-1.5 text-[13px] font-semibold text-white transition-colors duration-150 hover:bg-sage-dk"
          >
            {ctaLabel}
          </Link>
        )}
      </div>
    </div>
  );
}
