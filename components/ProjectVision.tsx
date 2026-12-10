import Link from "next/link";
import Footer from "@/components/Footer";
import JsonLd from "@/components/JsonLd";
import StatusBadge from "@/components/StatusBadge";
import { buildBreadcrumbJsonLd } from "@/lib/jsonld";
import type { Project } from "@/lib/projects";
import type { BadgeKey } from "@/data/badges";
import type { ReactNode } from "react";

const STATUS_TO_BADGE: Record<Project["status"], BadgeKey> = {
  "new-launch": "new",
  beta: "beta",
  live: "live",
  "in-development": "beta",
};

/**
 * Shared layout for the individual project landing pages
 * (/projects/echofy, /projects/bio-forge, /projects/planner,
 * /projects/calculator). Optional children render inside the page —
 * e.g. the calculator page shows the visitor's last calculated answer.
 */
export default function ProjectVision({
  project,
  children,
}: {
  project: Project;
  children?: ReactNode;
}) {
  const external = !!project.appUrl && project.appUrl.startsWith("http");
  const launchLabel = project.appUrl ? `Open ${project.name} →` : null;
  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: project.name, path: `/projects/${project.slug}` },
        ])}
      />
      <section className="px-6 pb-16 pt-20 md:px-12 md:py-20">
        <div className="mx-auto max-w-prose">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/"
              className="font-mono text-xs text-text-s transition-colors duration-150 hover:text-charcoal"
            >
              ← Back to VIDYA
            </Link>
            <StatusBadge kind={STATUS_TO_BADGE[project.status]} />
          </div>
          <div aria-hidden className={`mt-8 h-1 w-14 rounded-full ${project.header}`} />
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-charcoal md:text-4xl">
            {project.name}
          </h1>
          <p className="mt-2 font-mono text-xs uppercase tracking-[0.14em] text-sage-dk">
            {project.tagline}
          </p>
          {project.vision.map((para, i) => (
            <p key={i} className="mt-5 leading-relaxed text-text-s">
              {para}
            </p>
          ))}
          {children}
          {launchLabel && project.appUrl && (
            <div className="mt-10">
              {external ? (
                <a
                  href={project.appUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-primary"
                >
                  {launchLabel}
                </a>
              ) : (
                <Link href={project.appUrl} className="btn-primary">
                  {launchLabel}
                </Link>
              )}
            </div>
          )}
        </div>
      </section>
      <Footer />
    </>
  );
}
