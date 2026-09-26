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
};

export const PROJECTS: Project[] = [
  {
    slug: "echoey",
    name: "ECHOEY",
    tagline: "Audio Intelligence",
    description: "Understanding sound, voice, and music — an intelligence that listens.",
    header: "bg-hl-sage",
    vision: [
      "ECHOEY is VIDYA's audio intelligence module — a system built to truly listen. It goes beyond transcription: ECHOEY is being designed to understand timbre, intent, and emotion in sound, from a spoken sentence to a full musical composition.",
      "In the VIDYA architecture, ECHOEY plugs into the understanding core as a specialized sensory layer, feeding structured audio knowledge into reasoning and planning. The long-term vision is an intelligence that can hear context the way humans do — and answer with it.",
    ],
  },
  {
    slug: "bio-forge",
    name: "BIO FORGE",
    tagline: "Biology & Life",
    description: "A biology and life-sciences intelligence module.",
    header: "bg-hl-teal",
    vision: [
      "BIO FORGE is VIDYA's window into living systems — an intelligence module for biology and the life sciences. It is being designed to hold structured models of cells, organisms, and processes, and to reason about them the way a careful researcher would: with hypotheses, evidence, and verification.",
      "Within VIDYA, BIO FORGE extends the knowledge system into the domain of life — connecting experimental observations into a reasoning-ready graph. The long-term vision is an intelligence that can help ask better biological questions, not just retrieve known answers.",
    ],
  },
  {
    slug: "planner",
    name: "PLANNER",
    tagline: "Strategic Planning",
    description: "Strategic planning and goal decomposition system.",
    header: "bg-hl-peach",
    vision: [
      "PLANNER is VIDYA's strategic planning module — the part of the architecture that turns intent into executable structure. It decomposes ambitious goals into sub-goals, orders them by dependency and risk, and adapts the plan as reality pushes back.",
      "PLANNER sits at the heart of the cognitive loop: understanding defines what needs to happen, reasoning weighs how, and PLANNER commits to a sequence the execution layer can carry out. The long-term vision is planning that improves with every cycle it completes.",
    ],
  },
  {
    slug: "calculator",
    name: "CALCULATOR",
    tagline: "Math Reasoning",
    description: "Mathematical reasoning and symbolic computation engine.",
    header: "bg-hl-sand",
    vision: [
      "CALCULATOR is VIDYA's mathematical reasoning engine — a module for symbolic computation, proof, and quantitative sanity. It is being designed to work problems step by step, checking each derivation instead of guessing at outcomes.",
      "Inside the architecture, CALCULATOR anchors the verification layer for anything numeric: estimates, budgets, probabilities, and proofs. The long-term vision is an intelligence whose numbers you can audit — every step shown, every claim checkable.",
    ],
  },
];

export const getProject = (slug: string) =>
  PROJECTS.find((p) => p.slug === slug);
