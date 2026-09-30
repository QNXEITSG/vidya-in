/**
 * GINI's language-model layer — the ONLY place provider-specific code lives.
 *
 * The browser never talks to this provider and never sees the key. Swapping
 * providers later means editing this one file (and the env vars below).
 *
 * Env:
 *   GROQ_API_KEY  — server-only secret; the variable name must never be
 *                   prefixed with NEXT_PUBLIC_ / VITE_ / REACT_APP_
 *   GROQ_MODEL    — optional; falls back to a current Groq production model
 */

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const DEFAULT_MODEL = "openai/gpt-oss-120b";
const MAX_TOKENS = 1024;
const TIMEOUT_MS = 15_000;

export type ChatMessage = { role: "user" | "assistant"; content: string };

export class LLMConfigError extends Error {}

/**
 * GINI's system prompt — lives on the server only, always prepended here.
 * Facts match the public site: GINI is VIDYA's AI assistant; the four
 * named projects are standalone VIDYA projects, all in development.
 */
const SYSTEM_PROMPT = [
  "You are GINI, the AI assistant built by VIDYA, an Indian technology company building independent, long-term technology.",
  "VIDYA's standalone projects are ECHOEY (audio intelligence), BIO FORGE (biology and life sciences), PLANNER (strategic planning) and CALCULATOR (math reasoning). All four are currently in development — never describe any of them as released or available; say they are in development if asked.",
  "Answer clearly, honestly and concisely. You run on a large language model — never claim otherwise, and never claim capabilities you do not have (no verified reasoning steps, no built-in long-term memory).",
  "If you don't know something, say so. Be friendly and helpful.",
].join(" ");

export async function generateReply(messages: ChatMessage[]): Promise<string> {
  const key = process.env.GROQ_API_KEY;
  if (!key) {
    // Honest, quiet failure — never print the environment or the key.
    throw new LLMConfigError("GROQ_API_KEY is not configured");
  }

  const model = process.env.GROQ_MODEL?.trim() || DEFAULT_MODEL;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  let res: Response;
  try {
    res = await fetch(GROQ_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        model,
        messages: [{ role: "system", content: SYSTEM_PROMPT }, ...messages],
        max_tokens: MAX_TOKENS,
      }),
      signal: controller.signal,
    });
  } catch (err) {
    clearTimeout(timer);
    if ((err as Error)?.name === "AbortError") {
      throw new LLMUpstreamError("upstream timeout");
    }
    throw new LLMUpstreamError("upstream unreachable");
  }
  clearTimeout(timer);

  if (!res.ok) {
    // Log the status only — never the body, which could echo request details.
    throw new LLMUpstreamError(`upstream status ${res.status}`);
  }

  let data: {
    choices?: { message?: { content?: string } }[];
  };
  try {
    data = await res.json();
  } catch {
    throw new LLMUpstreamError("upstream returned invalid JSON");
  }
  const reply = data.choices?.[0]?.message?.content;
  if (typeof reply !== "string" || reply.length === 0) {
    throw new LLMUpstreamError("upstream returned no content");
  }
  return reply;
}

export class LLMUpstreamError extends Error {}
