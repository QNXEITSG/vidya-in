import { NextResponse } from "next/server";

/**
 * Mock GINI backend — swap this route for the real VIDYA API when it
 * exists. The client only depends on POST { message } → { reply }.
 */

const RESPONSES: { match: RegExp; reply: string }[] = [
  {
    match: /what is vidya|vidya ecosystem|about vidya/i,
    reply:
      "VIDYA is a long-term, independent intelligence infrastructure project — not a chatbot and not an LLM wrapper. It is a cognitive architecture designed to understand the world, reason about it, plan within it, create solutions, execute actions, and continuously learn. This frontend is its public face, and I am its interface.",
  },
  {
    match: /reason/i,
    reply:
      "VIDYA's reasoning is multi-step and explicit. Questions are decomposed, relevant knowledge is gathered, alternatives are weighed, and each step is verified before the next begins. The goal is not fluent answers — it is correct ones.",
  },
  {
    match: /learn/i,
    reply:
      "The learning loop closes after every task: verification compares what VIDYA did with what actually happened, and the difference is folded back into the knowledge system. The next plan starts smarter. Learning here is a property of the architecture, not an afterthought.",
  },
  {
    match: /gini|who are you|hello|hi|namaste/i,
    reply:
      "I am GINI — VIDYA's intelligence interface. I sit between you and the cognitive architecture: you ask, VIDYA understands, reasons, plans, and answers with verified steps. Ask me about VIDYA, reasoning, or how the system learns.",
  },
  {
    match: /echoey|bio.?forge|planner|calculator|project|space/i,
    reply:
      "The VIDYA ecosystem currently holds four vision modules: ECHOEY (audio intelligence), BIO FORGE (biology & life sciences), PLANNER (strategic planning and goal decomposition), and CALCULATOR (mathematical reasoning and symbolic computation). Each is documented on the VIDYA × SPACE page — shown as a vision, never as a locked 'coming soon'.",
  },
];

const FALLBACK =
  'That is a good question. In this MVP I answer from a small built-in knowledge base — the full VIDYA backend will stream complete, verified answers here. Try asking "What is VIDYA?" or "Explain reasoning".';

export async function POST(req: Request) {
  let message = "";
  try {
    const body = await req.json();
    if (typeof body?.message === "string") message = body.message;
  } catch {
    // fall through with empty message
  }

  // Simulated thinking time so the three-dot loader is visible
  await new Promise((r) => setTimeout(r, 600 + Math.random() * 600));

  const hit = RESPONSES.find((r) => r.match.test(message));
  return NextResponse.json({ reply: hit ? hit.reply : FALLBACK });
}
