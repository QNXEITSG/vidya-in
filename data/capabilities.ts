export type CapabilityStatus = "Ships today" | "Partial" | "Planned";

export type CapabilityEntry = {
  id: string;
  label: string;
  /** Design-goal description (framed honestly as aims, not exaggerated claims) */
  aim: string;
  status: CapabilityStatus;
  evidence: string;
};

export const LAB_LAST_UPDATED = "December 9, 2026";

/**
 * Single source of truth for the twelve cognitive architecture capabilities
 * consumed by both Home (compact grid) and VIDYA Lab (architecture + roadmap table).
 */
export const CAPABILITIES_DATA: CapabilityEntry[] = [
  {
    id: "understanding",
    label: "Understanding",
    aim: "Aims to parse input, intent, and constraints before acting.",
    status: "Partial",
    evidence:
      "Intent routing & math fast-path rules ship in GINI fast-tools; deep multi-turn semantic parsing is Planned.",
  },
  {
    id: "knowledge",
    label: "Knowledge",
    aim: "Aims to organize facts and relations so outputs stay consistent.",
    status: "Partial",
    evidence:
      "Explicit browser fact memory (vidya-gini-facts-v2) & local docs reader exist; knowledge graph is Planned.",
  },
  {
    id: "reasoning",
    label: "Reasoning",
    aim: "Aims to decompose problems into explicit, auditable steps.",
    status: "Partial",
    evidence:
      "Deterministic step-by-step math in CALCULATOR & strict RPN arithmetic in GINI ship today; general logic checking is Planned.",
  },
  {
    id: "planning",
    label: "Planning",
    aim: "Aims to turn goals and time budgets into ordered actions.",
    status: "Partial",
    evidence:
      "PLANNER builds ordered milestone schedules with .ics export today; autonomous multi-step execution planning is Planned.",
  },
  {
    id: "decision-making",
    label: "Decision Making",
    aim: "Aims to weigh tradeoffs explicitly before selecting a path.",
    status: "Planned",
    evidence:
      "Automated multi-option weighing loop is not implemented in this repository.",
  },
  {
    id: "execution",
    label: "Execution",
    aim: "Aims to carry out approved plans cleanly across instruments.",
    status: "Planned",
    evidence:
      "Autonomous tool orchestration is not shipped in this release.",
  },
  {
    id: "verification",
    label: "Verification",
    aim: "Aims to check outputs against deterministic rules and reality.",
    status: "Planned",
    evidence:
      "Deterministic checks run in CALCULATOR & BIO FORGE today; automated verification of open LLM prose is Planned.",
  },
  {
    id: "learning",
    label: "Learning",
    aim: "Aims to fold verified outcomes back into structured memory.",
    status: "Planned",
    evidence:
      "Automated post-task learning loops cannot be confirmed from current frontend/API code.",
  },
  {
    id: "memory",
    label: "Memory",
    aim: "Aims to provide transparent, user-controlled recall.",
    status: "Ships today",
    evidence:
      "Explicit local memory panel (list, edit, delete one, delete all) and session storage ship in GINI (paused offline).",
  },
  {
    id: "attention",
    label: "Attention",
    aim: "Aims to prioritize relevant context under strict size budgets.",
    status: "Planned",
    evidence:
      "Dynamic salience weighting module is not implemented in code.",
  },
  {
    id: "language",
    label: "Language",
    aim: "Aims to communicate plainly and concisely in English & Hindi context.",
    status: "Partial",
    evidence:
      "Uses self-hosted anna-1 inference when connected plus scripted offline answers and RPN math.",
  },
  {
    id: "creativity",
    label: "Creativity",
    aim: "Aims to pair open generation with tactile human authoring tools.",
    status: "Partial",
    evidence:
      "Generative prompts in GINI when connected alongside tactile human authoring in TYPE.IN; novelty scoring is Planned.",
  },
];

export const LAB_GLOSSARY: Array<{ term: string; definition: string }> = [
  {
    term: "anna-1",
    definition:
      "VIDYA's configured local model name served through the self-hosted GINI backend on the visitor's machine.",
  },
  {
    term: "Fast-path / Offline answer",
    definition:
      "Deterministic in-browser answers and strict RPN arithmetic available even when no backend is reachable.",
  },
  {
    term: "Local Documents",
    definition:
      "Files placed inside the self-hosted GINI documents folder on a user's own hardware for local retrieval.",
  },
  {
    term: "Ships today vs Planned",
    definition:
      "Strict status distinction separating features verified directly in this codebase from long-term research goals.",
  },
];
