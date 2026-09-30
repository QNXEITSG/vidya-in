/**
 * The twelve capabilities describing how VIDYA's AI thinks.
 * Single source shared by the Home page and the Lab page.
 */
export type Capability = { label: string; description: string };

export const CAPABILITIES: Capability[] = [
  { label: "Understanding", description: "Parses input, intent, and context." },
  { label: "Knowledge", description: "Structured, verifiable memory of the world." },
  { label: "Reasoning", description: "Multi-step, explicit logical inference." },
  { label: "Planning", description: "Decomposes goals into ordered actions." },
  { label: "Decision Making", description: "Weighs options and commits to paths." },
  { label: "Execution", description: "Carries out plans in the real world." },
  { label: "Verification", description: "Checks every output against reality." },
  { label: "Learning", description: "Folds each outcome back into the system." },
  { label: "Memory", description: "Long-term recall and retrieval." },
  { label: "Attention", description: "Focuses on what matters right now." },
  { label: "Language", description: "Expresses thought clearly and precisely." },
  { label: "Creativity", description: "Generates genuinely novel solutions." },
];
