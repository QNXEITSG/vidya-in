import Link from "next/link";
import Footer from "@/components/Footer";
import type { Project } from "@/lib/projects";
import type { ReactNode } from "react";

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
      <section className="px-6 pb-16 pt-20 md:px-12 md:py-20">
        <div className="mx-auto max-w-prose">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/"
              className="font-mono text-xs text-text-s transition-colors duration-150 hover:text-charcoal"
            >
              ← Back to VIDYA
            </Link>
            <span
              className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] ${
                project.status === "new-launch"
                  ? "border border-saffron bg-hl-sand text-charcoal"
                  : "border border-brdr bg-cream text-text-s"
              }`}
            >
              {project.status === "new-launch"
                ? "NEW LAUNCH"
                : project.status === "beta"
                  ? "BETA"
                  : project.status === "live"
                    ? "LIVE"
                    : "IN DEVELOPMENT"}
            </span>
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
