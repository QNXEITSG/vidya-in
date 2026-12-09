import type { BadgeKey } from "./badges";

export type VidyaApp = {
  slug: string;
  code: string;
  name: string;
  tagline: string;
  /** Short 1-line summary for Home responsive grid and navigation */
  summary: string;
  /** Extended summary for project overview pages */
  description: string;
  /** Tailwind pastel bar token class */
  headerClass: string;
  /** Live interactive route */
  href: string;
  /** Optional overview page route under /projects/ */
  projectHref?: string;
  /** Canonical primary badge (New, Beta, Live, Local) */
  badge: BadgeKey;
  /** Supporting secondary tags (e.g. Local) */
  badges: BadgeKey[];
  /** Key capabilities highlighted for this app */
  features: string[];
  /** Overview vision copy */
  vision: string[];
  /** SEO & JSON-LD fields */
  seoTitle: string;
  seoDescription: string;
  ogImage: string;
  ogAlt: string;
  applicationCategory: string;
  includeInProjects?: boolean;
};

/**
 * Single authoritative registry of every VIDYA instrument & app (Stage 2 · A5).
 * Adding a new app requires adding an entry here and its route page.
 */
export const APPS: VidyaApp[] = [
  {
    slug: "gini",
    code: "01",
    name: "GINI",
    tagline: "Intelligence Interface",
    summary:
      "Local-first AI assistant powered by anna-1, session memory, local docs, and offline math.",
    description:
      "VIDYA's local-first AI interface with offline starter answers, strict RPN math, persistent memory controls, and local document context when connected.",
    headerClass: "bg-hl-sage",
    href: "/gini",
    badge: "beta",
    badges: ["beta", "local"],
    features: [
      "Private local backend & anna-1 runtime",
      "Instant offline starter & RPN math fallback",
      "Editable & deletable on-device memory facts",
      "Local document search when connected",
    ],
    vision: [
      "GINI is built around private local intelligence: full inference and document search run on your own machine when active, while exact offline arithmetic and clear fallback answers ensure the page stays helpful when disconnected.",
    ],
    seoTitle: "GINI — Local AI Assistant | VIDYA",
    seoDescription:
      "Ask GINI anything with local memory, document search, and offline exact arithmetic. Runs locally or falls back gracefully without setup.",
    ogImage: "/og/gini.png",
    ogAlt: "GINI — VIDYA local AI assistant preview",
    applicationCategory: "UtilityApplication",
  },
  {
    slug: "type-in",
    code: "02",
    name: "TYPE.IN",
    tagline: "Tactile Typewriter",
    summary:
      "Mechanical writing & poetry studio with spring carriage, Desk Lamp, Web Audio, and 2x JPG cards.",
    description:
      "A tactile writing & poetry studio — live carriage mechanics, desk lamp spotlight, paper tints, and 2x JPG card export.",
    headerClass: "bg-hl-lavender",
    href: "/type-in",
    projectHref: "/projects/type-in",
    badge: "new",
    badges: ["new", "local"],
    features: [
      "Live carriage rail & synthesized bell",
      "Desk Lamp spotlight dark mode",
      "3 fonts, 4 paper tints & 4 inks",
      "Offline saved box & 2x JPG export",
    ],
    vision: [
      "TYPE.IN is VIDYA's tactile writing and poetry studio — designed to make putting words on a page feel physical again. A mechanical carriage glides along a steel rail in sync with your cursor, complete with synthesized keystrokes, spacebar thuds, and a carriage-return bell.",
      "Switch on the Desk Lamp for a focused dark-room spotlight cone that follows your typing, choose between Typewriter, Normal, and Calligraphy typography across four paper tints and four ink shades, stamp monochrome icons, and export or share crisp 2x JPG note cards straight from your browser.",
    ],
    seoTitle: "TYPE.IN — Tactile Typewriter Studio | VIDYA",
    seoDescription:
      "A calm mechanical typewriter & poetry studio with live carriage motion, synthesized sound, paper tints, and 2x JPG card export.",
    ogImage: "/og/type-in.png",
    ogAlt: "TYPE.IN mechanical typewriter studio preview",
    applicationCategory: "ProductivityApplication",
    includeInProjects: true,
  },
  {
    slug: "sangeet",
    code: "03",
    name: "Sangeet",
    tagline: "Audio Intelligence",
    summary:
      "Distraction-free music streaming, persistent mini-player, and 6-digit Start a Jam rooms.",
    description:
      "A full music streaming player — Start a Jam, search, albums, playlists and background playback.",
    headerClass: "bg-hl-sage",
    href: "/sangeet",
    projectHref: "/projects/sangeet",
    badge: "beta",
    badges: ["beta"],
    features: [
      "Start a Jam with 6-digit code (max 4)",
      "Host-controlled timestamp sync & reconnect",
      "Persistent cross-page mini-player & Media Session",
      "Debounced search & smart track queue",
    ],
    vision: [
      "Sangeet is VIDYA's audio intelligence project — a calm player built to listen cleanly. It searches and plays catalog tracks via YouTube's official IFrame player with a persistent cross-page mini-player, queue, and Start a Jam synchronized listening rooms.",
      "Sangeet pairs crisp personal playback with synchronized rooms for up to four listeners at once, while documenting its upstream streaming sources clearly.",
    ],
    seoTitle: "Sangeet — Music & Shared Jam Rooms | VIDYA",
    seoDescription:
      "Stream music distraction-free with a persistent player, playlists, search, and 6-digit Start a Jam synchronized listening rooms.",
    ogImage: "/og/sangeet.png",
    ogAlt: "Sangeet audio streaming and Jam rooms preview",
    applicationCategory: "MultimediaApplication",
    includeInProjects: true,
  },
  {
    slug: "bio-forge",
    code: "04",
    name: "BIO FORGE",
    tagline: "Biology & Life",
    summary:
      "On-device FASTA/DNA/RNA/protein analyzer with GC%, frame translation, and learning Q&A.",
    description:
      "Instant DNA, RNA and protein sequence workbench alongside learning-only biology Q&A.",
    headerClass: "bg-hl-teal",
    href: "/bio-forge",
    projectHref: "/projects/bio-forge",
    badge: "beta",
    badges: ["beta", "local"],
    features: [
      "Base counts & GC content metrics",
      "Reverse complement & transcription",
      "Codon-to-protein translation (3 frames)",
      "Learning-only biology Q&A box",
    ],
    vision: [
      "BIO FORGE is VIDYA's on-device sequence workbench for exploring DNA, RNA, and amino acid chains instantly with FASTA/raw support and clear alphabet validation.",
      "Sequence calculations run deterministically in your browser worker; the companion learning Q&A stays strictly educational and never gives medical or wet-lab advice.",
    ],
    seoTitle: "BIO FORGE — Sequence Workbench | VIDYA",
    seoDescription:
      "Instant DNA, RNA & protein sequence analysis — base counts, GC content, reverse complement, translation, and biology learning Q&A.",
    ogImage: "/og/bio-forge.png",
    ogAlt: "BIO FORGE DNA, RNA and protein workbench preview",
    applicationCategory: "EducationalApplication",
    includeInProjects: true,
  },
  {
    slug: "planner",
    code: "05",
    name: "PLANNER",
    tagline: "Strategic Planning",
    summary:
      "Turn goals, deadlines, and daily hours into checkable milestones with Markdown & ICS export.",
    description: "Strategic planning and goal decomposition system with offline fallback and ICS calendar export.",
    headerClass: "bg-hl-peach",
    href: "/planner",
    projectHref: "/projects/planner",
    badge: "beta",
    badges: ["beta", "local"],
    features: [
      "Milestone & dependency scheduling",
      "Keyboard & drag task reordering",
      "Deterministic offline schedule generator",
      "Markdown & valid .ics calendar export",
    ],
    vision: [
      "PLANNER turns a concrete goal, target deadline, and realistic daily hours into ordered milestones and tasks that stay saved privately in your browser.",
      "Refusing impossible timelines with clear explanations and exporting both Markdown and standard .ics calendar schedules keep every plan grounded in real capacity.",
    ],
    seoTitle: "PLANNER — Structured Goal Roadmaps | VIDYA",
    seoDescription:
      "Turn any goal, deadline, and daily hour budget into ordered milestones and checkable tasks saved privately in your browser.",
    ogImage: "/og/planner.png",
    ogAlt: "PLANNER structured goal roadmap preview",
    applicationCategory: "ProductivityApplication",
    includeInProjects: true,
  },
  {
    slug: "calculator",
    code: "06",
    name: "CALCULATOR",
    tagline: "Math Reasoning",
    summary:
      "Step-by-step arithmetic, equations, derivatives, integrals, and private in-browser camera OCR.",
    description: "Mathematical reasoning and symbolic computation engine with auditable steps and local OCR.",
    headerClass: "bg-hl-sand",
    href: "/calculator",
    projectHref: "/projects/calculator",
    badge: "live",
    badges: ["live", "local"],
    features: [
      "Symbolic algebra & calculus engine",
      "Numbered steps & named math rules",
      "On-device camera capture & OCR crop",
      "20-entry local history & re-run",
    ],
    vision: [
      "CALCULATOR is VIDYA's deterministic mathematics engine for arithmetic, algebra, derivatives, integrals, and combinatorics — showing every step clearly so every claim is checkable.",
      "Optional camera capture crops and reads problems purely in your browser without uploading photos.",
    ],
    seoTitle: "CALCULATOR — Step-by-Step Math & OCR | VIDYA",
    seoDescription:
      "Step-by-step arithmetic, equations, derivatives, integrals, and on-device camera OCR math recognition computed right in your browser.",
    ogImage: "/og/calculator.png",
    ogAlt: "CALCULATOR step-by-step math and camera OCR preview",
    applicationCategory: "EducationalApplication",
    includeInProjects: true,
  },
  {
    slug: "space",
    code: "07",
    name: "VIDYA × SPACE",
    tagline: "Interactive Cosmos",
    summary:
      "Interactive 3D journey through the Solar System, black holes, galaxies, and real NASA/ISRO missions.",
    description:
      "Interactive cosmic voyage from Earth to deep-space missions with quality presets and accessible HTML facts.",
    headerClass: "bg-hl-teal",
    href: "/space",
    badge: "live",
    badges: ["live", "local"],
    features: [
      "Solar System, black holes & galaxy scenes",
      "Auto quality tiers (Low / Medium / High)",
      "Weight/age calculator & scale comparator",
      "Keyboard controls & verified NASA/ISRO facts",
    ],
    vision: [
      "VIDYA × SPACE blends WebGL scenes with verified astronomical records so visitors can pilot from the inner planets outward through gravitational lensing, galaxies, and real human & robotic missions.",
    ],
    seoTitle: "VIDYA × SPACE — Interactive Cosmos Journey",
    seoDescription:
      "Travel from the Solar System through black holes, galaxies, and NASA/ISRO space missions in an interactive 3D cosmos experience.",
    ogImage: "/og/space.png",
    ogAlt: "VIDYA × SPACE interactive 3D cosmos journey preview",
    applicationCategory: "EducationalApplication",
  },
];

export function getAppBySlug(slug: string): VidyaApp | undefined {
  return APPS.find((app) => app.slug === slug);
}

export function getAppCounts() {
  return {
    total: APPS.length,
    live: APPS.filter((a) => a.badge === "live" || a.badge === "new").length,
    beta: APPS.filter((a) => a.badge === "beta").length,
    local: APPS.filter((a) => a.badges.includes("local")).length,
  };
}
