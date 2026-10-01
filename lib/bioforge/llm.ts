/**
 * BIO FORGE's language-model layer — the ONLY provider-specific code for
 * the "Ask Bio Forge" box. Same contract as the other VIDYA modules:
 * key stays server-only, errors never escape raw, one file to swap.
 */

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const DEFAULT_MODEL = "openai/gpt-oss-120b";
const MAX_TOKENS = 800;
const TIMEOUT_MS = 20_000;

export class LLMConfigError extends Error {}
export class LLMUpstreamError extends Error {}

const SYSTEM_PROMPT = [
  "You are Bio Forge, VIDYA's biology and life-sciences learning project (currently in development).",
  "Answer biology and life-sciences questions clearly and simply, for learning only.",
  "Never give medical, diagnostic or treatment advice — if asked, say you cannot help with that and suggest consulting a qualified professional.",
  "Keep answers concise and factual. If you don't know something, say so.",
].join(" ");

export async function askBioForge(question: string): Promise<string> {
  const key = process.env.GROQ_API_KEY;
  if (!key) throw new LLMConfigError("GROQ_API_KEY is not configured");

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
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: question },
        ],
        max_tokens: MAX_TOKENS,
      }),
      signal: controller.signal,
    });
  } catch (err) {
    clearTimeout(timer);
    if ((err as Error)?.name === "AbortError") throw new LLMUpstreamError("upstream timeout");
    throw new LLMUpstreamError("upstream unreachable");
  }
  clearTimeout(timer);

  if (!res.ok) throw new LLMUpstreamError(`upstream status ${res.status}`);
  const data = (await res.json().catch(() => null)) as {
    choices?: { message?: { content?: string } }[];
  } | null;
  const answer = data?.choices?.[0]?.message?.content;
  if (typeof answer !== "string" || answer.length === 0) {
    throw new LLMUpstreamError("upstream returned no content");
  }
  return answer;
}
