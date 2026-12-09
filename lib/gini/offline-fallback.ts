import { tryFastpath, tryMath } from "./fast-tools";

export const GINI_STARTER_PROMPTS = [
  "What is VIDYA?",
  "Tell me about TYPE.IN and the projects",
  "Calculate (128 * 45) / 12 + 37",
  "What can you do?",
] as const;

export const HEALTH_TIMEOUT_MS = 8_000;
export const HEALTH_RETRY_DELAYS_MS = [2_000, 4_000, 8_000] as const;
export const REQUEST_TIMEOUT_MS = 30_000;

export type OfflineFallbackResult = {
  text: string;
  matched: boolean;
  kind: "starter" | "math" | "unavailable";
};

/**
 * Strip ASCII control characters (keeping tabs and newlines) so rendered text
 * stays safe and predictable without ever touching innerHTML.
 */
export function sanitizeGiniText(raw: string): string {
  return raw.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
}

/**
 * Scripted + exact-arithmetic fallback used when GINI's full backend is offline.
 */
export function resolveOfflineFallback(prompt: string): OfflineFallbackResult {
  const cleaned = sanitizeGiniText(prompt).trim();

  if (/\bwhat is vidya\b/i.test(cleaned)) {
    return {
      matched: true,
      kind: "starter",
      text: [
        "VIDYA is an Indian technology company building independent, long-term software and intelligence — Built in India. Built to last.",
        "",
        "Our workspace brings together GINI (local AI assistant), TYPE.IN (tactile typewriter studio), Sangeet (music streaming + 6-digit Start a Jam rooms), BIO FORGE, PLANNER, CALCULATOR, and VIDYA × SPACE.",
      ].join("\n"),
    };
  }

  if (/\btype\.?in\b/i.test(cleaned) && /\bproject/i.test(cleaned)) {
    return {
      matched: true,
      kind: "starter",
      text: [
        "TYPE.IN is VIDYA's newest launch — a calm mechanical typewriter & poetry studio with spring carriage movement, synthesized sound, paper tints, Desk Lamp mode, and 2x JPG export (/type-in).",
        "",
        "Other VIDYA apps include GINI (/gini), Sangeet audio streaming & Start a Jam (/sangeet), BIO FORGE sequence tools (/bio-forge), PLANNER goal roadmaps (/planner), CALCULATOR symbolic math & camera OCR (/calculator), and VIDYA × SPACE (/space).",
      ].join("\n"),
    };
  }

  const mathReply = tryMath(cleaned);
  if (mathReply) {
    return {
      matched: true,
      kind: "math",
      text: mathReply,
    };
  }

  if (/\bwhat can you do\b/i.test(cleaned)) {
    return {
      matched: true,
      kind: "starter",
      text: [
        "Right now GINI is in offline fallback mode. While offline I can:",
        "- Answer starter questions about VIDYA, TYPE.IN, and VIDYA's apps",
        "- Compute exact arithmetic locally (for example: Calculate (128 * 45) / 12 + 37 = 517)",
        "",
        "When connected to the local anna-1 backend on your machine, I also unlock open conversation, persistent memory, and local document search.",
      ].join("\n"),
    };
  }

  const fastReply = tryFastpath(cleaned);
  if (fastReply) {
    return {
      matched: true,
      kind: "starter",
      text: sanitizeGiniText(fastReply),
    };
  }

  return {
    matched: false,
    kind: "unavailable",
    text: "The full GINI conversational assistant is unavailable right now while offline. You can still try exact arithmetic or any of the four starter questions above, or press Retry once your local GINI server is running.",
  };
}
