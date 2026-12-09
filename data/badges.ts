export type BadgeKey = "new" | "beta" | "live" | "local";

export type BadgeMeta = {
  key: BadgeKey;
  label: string;
  meaning: string;
};

/**
 * Canonical four-label badge registry (Stage 2 · A4).
 * Every badge across navigation, cards, pages, and footer legend reads here.
 */
export const BADGES: Record<BadgeKey, BadgeMeta> = {
  new: {
    key: "new",
    label: "New",
    meaning: "Launched in the last 60 days",
  },
  beta: {
    key: "beta",
    label: "Beta",
    meaning: "Works, still changing",
  },
  live: {
    key: "live",
    label: "Live",
    meaning: "Stable",
  },
  local: {
    key: "local",
    label: "Local",
    meaning: "Runs on the device",
  },
};

export const BADGE_ORDER: BadgeKey[] = ["new", "beta", "live", "local"];
