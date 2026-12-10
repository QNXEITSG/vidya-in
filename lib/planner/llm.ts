/**
 * PLANNER's language-model layer — the ONLY provider-specific code for
 * plan generation. Same contract as lib/llm.ts (GINI): the key stays
 * server-only, provider errors never escape raw, and the whole module
 * can be swapped by editing this one file.
 *
 * Output contract: a validated Plan or a thrown error — the route
 * falls back to the rule-based planner on any failure, so this module
 * can never put an unvalidated plan in front of the user.
 */

import { daysUntil, type Plan, type PlanInput, validatePlan } from "./generate";

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const DEFAULT_MODEL = "openai/gpt-oss-120b";
const MAX_TOKENS = 1500;
const TIMEOUT_MS = 20_000;

export class LLMConfigError extends Error {}
export class LLMUpstreamError extends Error {}

const SYSTEM_PROMPT = [
  "You are PLANNER, the strategic planning project built by VIDYA (currently in development).",
  "Given a goal, a deadline and the hours available per day, produce a realistic, ordered plan.",
  "Respond with ONLY valid JSON — no markdown, no commentary — exactly this shape:",
  '{"milestones":[{"name":string,"tasks":[{"title":string,"hours":number}]}]}',
  "Rules: 3 to 5 milestones; 2 to 5 tasks per milestone; task titles are concrete actions related to the goal;",
  "hours are numbers (0.5 steps) and the plan's total hours must not exceed the available budget.",
].join(" ");

export async function generatePlanWithAI(input: PlanInput): Promise<Plan> {
  const key = process.env.GROQ_API_KEY;
  if (!key) throw new LLMConfigError("GROQ_API_KEY is not configured");

  const model = process.env.GROQ_MODEL?.trim() || DEFAULT_MODEL;
  const days = daysUntil(input.deadline);
  const budget = Math.round(days * input.hoursPerDay * 2) / 2;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  let text: string;
  try {
    const res = await fetch(GROQ_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          {
            role: "user",
            content: JSON.stringify({
              goal: input.goal,
              deadline: input.deadline,
              daysRemaining: days,
              hoursPerDay: input.hoursPerDay,
              totalBudgetHours: budget,
            }),
          },
        ],
        max_tokens: MAX_TOKENS,
      }),
      signal: controller.signal,
    });
    if (!res.ok) throw new LLMUpstreamError(`upstream status ${res.status}`);
    const data = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    text = data.choices?.[0]?.message?.content ?? "";
  } catch (err) {
    clearTimeout(timer);
    if (err instanceof LLMUpstreamError) throw err;
    if ((err as Error)?.name === "AbortError") throw new LLMUpstreamError("upstream timeout");
    throw new LLMUpstreamError("upstream unreachable");
  }
  clearTimeout(timer);

  // strip optional markdown fences, then parse
  const cleaned = text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```\s*$/, "").trim();
  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    throw new LLMUpstreamError("upstream returned invalid JSON");
  }
  const plan = validatePlan(parsed, input);
  if (!plan) throw new LLMUpstreamError("upstream plan failed validation");
  return plan;
}
