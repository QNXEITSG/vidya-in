/* ==========================================================================
   VIDYA — GINI serverless proxy  (Vercel function: POST /api/gini/chat)

   The intelligence key lives ONLY in the server environment
   (Vercel → Project → Settings → Environment Variables).
   It is never stored in this repository, never sent to the browser,
   and never appears in any frontend file. This file is the ONLY place
   the intelligence provider is referenced — the rest of VIDYA
   (home, projects, space) is fully independent of it.
   ========================================================================== */

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";

const SYSTEM_PROMPT = `You are GINI — General Intelligence Network Interface,
the conversational intelligence interface of VIDYA.
VIDYA is a knowledge and intelligence ecosystem exploring science, technology,
space, research, systems and human knowledge.
Help users understand, explore, reason, create, analyze and learn.
Be accurate, clear and useful.
Do not fabricate facts, research, tools, actions or results.
Never claim to have performed an action unless the system actually performed it.
Clearly communicate uncertainty when information is unknown.
Do not reveal private chain-of-thought or hidden reasoning.
Provide useful explanations, calculations, conclusions and concise reasoning
summaries instead.
You are a conversational intelligence interface, not an omnipotent fictional
system.`;

module.exports = async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const key = process.env.GROQ_API_KEY;
  if (!key) {
    /* key not added yet — honest state, no secrets leaked */
    return res.status(503).json({
      error: "GINI is not configured yet — the intelligence credentials are missing on the server.",
    });
  }
  const model = process.env.GROQ_MODEL || "llama-3.3-70b-versatile";

  let messages;
  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
    messages = (Array.isArray(body?.messages) ? body.messages : [])
      .filter((m) => m && typeof m.content === "string" && m.content.trim())
      .slice(-16)
      .map((m) => ({
        role: m.role === "assistant" ? "assistant" : "user",
        content: m.content.slice(0, 8000),
      }));
  } catch (e) {
    return res.status(400).json({ error: "Invalid request body" });
  }
  if (!messages.length) return res.status(400).json({ error: "No messages provided" });

  try {
    const upstream = await fetch(GROQ_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        messages: [{ role: "system", content: SYSTEM_PROMPT }, ...messages],
        stream: true,
      }),
    });

    if (!upstream.ok) {
      const detail = await upstream.text().catch(() => "");
      console.error("Upstream error:", upstream.status, String(detail).slice(0, 400));
      return res.status(502).json({ error: "GINI could not reach its intelligence service." });
    }

    /* stream Groq's SSE straight through — progressive rendering, no faking */
    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache");
    const reader = upstream.body.getReader();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      res.write(Buffer.from(value));
    }
    res.end();
  } catch (err) {
    console.error("GINI proxy error:", err);
    if (!res.headersSent) return res.status(502).json({ error: "GINI is currently unavailable." });
    try { res.end(); } catch (e) { /* client gone */ }
  }
};
