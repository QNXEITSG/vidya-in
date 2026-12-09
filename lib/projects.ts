import { APPS, getAppBySlug } from "@/data/apps";

export type ProjectStatus = "live" | "beta" | "in-development" | "new-launch";

export type Project = {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  header: string;
  vision: string[];
  appUrl?: string;
  status: ProjectStatus;
};

/**
 * Compatibility adapter deriving project overview metadata directly from
 * the unified `data/apps.ts` catalog.
 */
export const PROJECTS: Project[] = APPS.filter((a) => a.includeInProjects).map(
  (a) => ({
    slug: a.slug,
    name: a.name,
    tagline: a.tagline,
    description: a.description,
    header: a.headerClass,
    vision: a.vision,
    appUrl: a.href,
    status: a.badge === "new" ? "new-launch" : a.badge === "live" ? "live" : "beta",
  }),
);

export const getProject = (slug: string): Project | undefined => {
  const fromProjects = PROJECTS.find((p) => p.slug === slug);
  if (fromProjects) return fromProjects;
  const app = getAppBySlug(slug);
  if (!app) return undefined;
  return {
    slug: app.slug,
    name: app.name,
    tagline: app.tagline,
    description: app.description,
    header: app.headerClass,
    vision: app.vision,
    appUrl: app.href,
    status: app.badge === "new" ? "new-launch" : app.badge === "live" ? "live" : "beta",
  };
};
