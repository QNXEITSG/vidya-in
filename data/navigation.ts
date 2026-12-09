import { APPS } from "./apps";
import type { BadgeKey } from "./badges";

export type NavItem = {
  label: string;
  href: string;
  badge?: BadgeKey;
};

export const PRIMARY_NAV_ITEMS: NavItem[] = [
  { label: "Home", href: "/" },
  { label: "GINI", href: "/gini" },
  { label: "VIDYA × SPACE", href: "/space" },
  { label: "VIDYA Lab", href: "/lab" },
];

export const APP_NAV_ITEMS: NavItem[] = APPS.filter(
  (a) => a.slug !== "gini" && a.slug !== "space",
).map((a) => ({
  label: a.name,
  href: a.href,
  badge: a.badge,
}));

export const UTILITY_NAV_ROUTES = [
  "/privacy",
  "/terms",
  "/contact",
  "/changelog",
] as const;
