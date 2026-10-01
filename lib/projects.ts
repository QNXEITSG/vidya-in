export type ProjectStatus = "live" | "beta" | "in-development";

export type Project = {
  slug: string;
  name: string;
  tagline: string;
  /** 1-line card description (max 3 lines on card) */
  description: string;
  /** Tailwind class for the pastel header block */
  header: string;
  /** Vision paragraphs for the individual project page */
  vision: string[];
  /**
   * Where the working app lives. Set → cards and the details page link
   * straight to the app ("Open <Name>"); unset → links go to the details
   * page and the card reads "Explore Project".
   * In-site path (e.g. "/calculator") or external URL.
   */
  appUrl?: string;
  status: ProjectStatus;
};

export const PROJECTS: Project[] = [
  {
    slug: "echofy",
    name: "Echofy",
    tagline: "Audio Intelligence",
    description: "A full music streaming player — search, albums, playlists and background playback.",
    header: "bg-hl-sage",
    appUrl: "/echofy",
    status: "beta",
    vision: [
      "Echofy is VIDYA's audio intelligence project — a system built to truly listen. The Echofy web player streams music from YouTube Music with a full player experience: a live home feed, search across songs, albums, playlists and artists, an autoplay queue, and background playback that follows you across the whole VIDYA site.",
      "Echofy also lives as a standalone Android app built by VIDYA — a YouTube Music client in Kotlin with synced lyrics, offline caching and Material You theming. The long-term vision is an intelligence that can hear context the way humans do — and answer with it.",
    ],
  },
  {
    slug: "bio-forge",
    name: "BIO FORGE",
    tagline: "Biology & Life",
    description: "A biology and life-sciences intelligence.",
    header: "bg-hl-teal",
    appUrl: "/bio-forge",
    status: "beta",
    vision: [
      "BIO FORGE is VIDYA's window into living systems — an intelligence project for biology and the life sciences. It is being designed to hold structured models of cells, organisms, and processes, and to reason about them the way a careful researcher would: with hypotheses, evidence, and verification.",
      "BIO FORGE is a standalone project built by VIDYA and is currently in development. The long-term vision is an intelligence that can help ask better biological questions, not just retrieve known answers.",
    ],
  },
  {
    slug: "planner",
    name: "PLANNER",
    tagline: "Strategic Planning",
    description: "Strategic planning and goal decomposition system.",
    header: "bg-hl-peach",
    appUrl: "/planner",
    status: "beta",
    vision: [
      "PLANNER is VIDYA's strategic planning project — a system that turns intent into executable structure. It decomposes ambitious goals into sub-goals, orders them by dependency and risk, and adapts the plan as reality pushes back.",
      "PLANNER is a standalone project built by VIDYA and is currently in development. The long-term vision is planning that improves with every cycle it completes.",
    ],
  },
  {
    slug: "calculator",
    name: "CALCULATOR",
    tagline: "Math Reasoning",
    description: "Mathematical reasoning and symbolic computation engine.",
    header: "bg-hl-sand",
    appUrl: "/calculator",
    status: "beta",
    vision: [
      "CALCULATOR is VIDYA's mathematical reasoning engine for symbolic computation, proof, and quantitative sanity. It is being designed to work problems step by step, checking each derivation instead of guessing at outcomes.",
      "CALCULATOR is a standalone project built by VIDYA and is currently in development. The long-term vision is an intelligence whose numbers you can audit — every step shown, every claim checkable.",
    ],
  },
];

export const getProject = (slug: string) =>
  PROJECTS.find((p) => p.slug === slug);
