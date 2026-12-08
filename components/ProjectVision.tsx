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
      <div className={`relative h-40 w-full ${project.header}`}>
        <span
          className={`absolute left-6 top-6 rounded-full px-3 py-1.5 text-[11px] font-bold tracking-wide ${
            project.status === "new-launch"
              ? "bg-saffron text-white shadow-sm"
              : "bg-cream text-charcoal"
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
