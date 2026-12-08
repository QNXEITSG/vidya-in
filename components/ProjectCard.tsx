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
    <div className="group flex min-h-[200px] flex-col overflow-hidden rounded-xl border border-brdr bg-card transition-colors duration-150 hover:border-text-s">
      <div className={`h-1 shrink-0 ${project.header}`} />
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-base font-bold tracking-tight text-charcoal">
            {project.name}
          </h3>
          <span
            className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] ${
              project.status === "new-launch"
                ? "border border-saffron bg-hl-sand text-saffron"
                : "border border-brdr bg-cream text-text-s"
            }`}
          >
            {STATUS_LABEL[project.status]}
          </span>
        </div>
        <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.12em] text-sage-dk">
          {project.tagline}
        </p>
        <p className="mt-2.5 line-clamp-3 text-[13px] leading-relaxed text-text-s">
          {project.description}
        </p>
        {external ? (
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-secondary mt-auto w-full !min-h-9 !py-1.5 text-[13px]"
          >
            {ctaLabel}
          </a>
        ) : (
          <Link
            href={href}
            className="btn-secondary mt-auto w-full !min-h-9 !py-1.5 text-[13px]"
          >
            {ctaLabel}
          </Link>
        )}
      </div>
    </div>
  );
}
