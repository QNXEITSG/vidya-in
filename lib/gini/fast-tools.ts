/**
 * Instant offline fast-path replies, strict Shunting-Yard RPN arithmetic
 * (no eval), and per-user memory intent helpers — ported from
 * d:\vidya\gini\server\fast_tools.py and memory_store.py.
 */

export type MemoryFact = {
  category: string;
  topic: string;
  value: string;
};

function formatTime(): string {
  return new Date().toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

function formatDate(): string {
  return new Date().toLocaleDateString("en-US", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

function greet(): string {
  const hour = new Date().getHours();
  const part = hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening";
  return `Good ${part}! GINI here — bataiye, how can I help you today?`;
}

const FASTPATH_RULES: Array<[RegExp, () => string]> = [
  [
    /^\s*(hi+|hell+o|hey+|namaste|namaskar|salaam|hola|yo)[!.\s]*$/i,
    greet,
  ],
  [
    /\b(how are you|how r u|kaise ho|kya haal hai|kaisi ho|sab theek)\b/i,
    () => "Main ekdum badhiya hoon, ready to help. How are you doing?",
  ],
  [
    /\b(what.*time|time kya|kya time|time bata|current time|time kitna)\b/i,
    () => `It's ${formatTime()} right now.`,
  ],
  [
    /\b(what.*(date|day).*(is it|today)|today'?s date|aaj ki date|aaj kaun sa din|date bata)\b/i,
    () => `Today is ${formatDate()}.`,
  ],
  [
    /\b(what can you do|kya kar sakte ho|kya kar sakti ho|your features)\b/i,
    () =>
      [
        "I am GINI, VIDYA's local-first AI assistant. Here is what I can do right here:",
        "- **Local AI Chat**: connects directly to VIDYA's local GINI server & Ollama (`anna-1`) when active",
        "- **VIDYA & Apps Guide**: ask me about VIDYA, `TYPE.IN`, `Sangeet` (including Start a Jam), `BIO FORGE`, `PLANNER`, `CALCULATOR`, or `VIDYA × SPACE`",
        "- **Persistent Memory**: say `remember my favorite editor is Neovim` and ask `what is my favorite editor?`",
        "- **Exact Math**: instant step-free offline evaluation like `Calculate (128 * 45) / 12 + 37`",
      ].join("\n"),
  ],
  [
    /\b(what is vidya|about vidya|tell me about vidya|who is vidya|vidya kya hai)\b/i,
    () =>
      [
        "**VIDYA** is an Indian technology company building independent, long-term intelligence and software — made in India, made affordable, made to last.",
        "",
        "Our workspace spans **GINI** (local AI), **TYPE.IN** (New Launch tactile writing studio), **Sangeet** (music streaming + 6-digit Start a Jam rooms), **BIO FORGE**, **PLANNER**, **CALCULATOR**, and **VIDYA × SPACE**.",
      ].join("\n"),
  ],
  [
    /\b(type\.?in|projects|apps on vidya|website apps|tell me about the projects|what apps)\b/i,
    () =>
      [
        "VIDYA includes seven integrated tools:",
        "- **TYPE.IN (New Launch)**: tactile typewriter studio with spring carriage rail, Desk Lamp dark mode, 4 paper tints, 3 fonts, and 2x JPG export (`/type-in`)",
        "- **GINI**: local-first AI interface powered by Ollama `anna-1`, memory, local docs, and exact RPN math (`/gini`)",
        "- **Sangeet**: music streaming with 6-digit **Start a Jam** live rooms (max 4 listeners) (`/sangeet`)",
        "- **BIO FORGE**: on-device DNA/RNA/protein sequence analyzer (`/bio-forge`)",
        "- **PLANNER**: milestone & schedule builder (`/planner`)",
        "- **CALCULATOR**: symbolic algebra, calculus & camera OCR (`/calculator`)",
        "- **VIDYA × SPACE**: interactive solar system, black holes, galaxies & rocket explorer (`/space`)",
      ].join("\n"),
  ],
  [
    /\b(sangeet|start a jam|jam session|echofy)\b/i,
    () =>
      "**Sangeet** (`/sangeet`) is VIDYA's audio intelligence player. You can search and play music across pages with the persistent mini-player, or tap **Start a Jam** to generate a 6-digit code where up to 4 people listen in sync under the host's playback controls.",
  ],
];

export function tryFastpath(text: string): string | null {
  for (const [pattern, builder] of FASTPATH_RULES) {
    if (pattern.test(text)) {
      return builder();
    }
  }
  return null;
}

/* ── Strict Shunting-Yard Arithmetic Evaluator ──────────────────── */

const PREFIX_RE =
  /^(?:please\s+)?(?:calculate|calc|compute|what(?:'s| is|s)|solve|evaluate)\s+/i;
const WORD_OPS: Array<[RegExp, string]> = [
  [/\bmultiplied\s+by\b/gi, "*"],
  [/\bdivided\s+by\b/gi, "/"],
  [/\bplus\b/gi, "+"],
  [/\bminus\b/gi, "-"],
  [/\btimes\b/gi, "*"],
  [/\binto\b/gi, "*"],
];
const TOKEN_RE = /\d+(?:\.\d+)?|[+\-*/%()]/g;
const NUMBER_RE = /^\d+(?:\.\d+)?$/;
const PRECEDENCE: Record<string, number> = {
  "u-": 3,
  "*": 2,
  "/": 2,
  "%": 2,
  "+": 1,
  "-": 1,
};

function evaluateTokens(tokens: string[]): number | null {
  const parsed: string[] = [];
  let prev: string | null = null;
  for (const tok of tokens) {
    if (tok === "-" && (prev === null || "+-*/%(".includes(prev))) {
      parsed.push("u-");
    } else {
      parsed.push(tok);
    }
    prev = tok;
  }

  const output: string[] = [];
  const ops: string[] = [];
  for (const tok of parsed) {
    if (NUMBER_RE.test(tok)) {
      output.push(tok);
    } else if (tok === "u-") {
      ops.push(tok);
    } else if (tok in PRECEDENCE) {
      while (
        ops.length > 0 &&
        ops[ops.length - 1] !== "(" &&
        (PRECEDENCE[ops[ops.length - 1]] ?? 0) >= PRECEDENCE[tok]
      ) {
        output.push(ops.pop()!);
      }
      ops.push(tok);
    } else if (tok === "(") {
      ops.push(tok);
    } else if (tok === ")") {
      while (ops.length > 0 && ops[ops.length - 1] !== "(") {
        output.push(ops.pop()!);
      }
      if (ops.length === 0) return null;
      ops.pop();
    } else {
      return null;
    }
  }

  while (ops.length > 0) {
    const top = ops.pop()!;
    if (top === "(") return null;
    output.push(top);
  }

  const stack: number[] = [];
  for (const tok of output) {
    if (tok === "u-") {
      if (stack.length === 0) return null;
      stack.push(-stack.pop()!);
    } else if (tok in PRECEDENCE) {
      if (stack.length < 2) return null;
      const b = stack.pop()!;
      const a = stack.pop()!;
      if ((tok === "/" || tok === "%") && b === 0) return null;
      if (tok === "+") stack.push(a + b);
      else if (tok === "-") stack.push(a - b);
      else if (tok === "*") stack.push(a * b);
      else if (tok === "/") stack.push(a / b);
      else stack.push(a % b);
    } else if (NUMBER_RE.test(tok)) {
      stack.push(Number(tok));
    } else {
      return null;
    }
  }

  return stack.length === 1 && Number.isFinite(stack[0]) ? stack[0] : null;
}

export function tryMath(text: string): string | null {
  let expr = text.trim().replace(/[?!.\s]+$/, "").trim();
  expr = expr.replace(PREFIX_RE, "").trim();
  for (const [pattern, symbol] of WORD_OPS) {
    expr = expr.replace(pattern, symbol);
  }

  const tokens = expr.match(TOKEN_RE);
  const leftover = expr.replace(TOKEN_RE, " ").trim();
  if (leftover || !tokens || tokens.length === 0) {
    return null;
  }
  if (!tokens.some((t) => "+-*/%".includes(t))) {
    return null;
  }

  const result = evaluateTokens(tokens);
  if (result === null) return null;
  const formatted = Number.isInteger(result)
    ? String(result)
    : Number(result.toFixed(10)).toString();
  return `The result is ${formatted}.`;
}

/* ── Memory intent helpers (matches d:\vidya\gini\server\memory_store.py) ── */

function deriveTopic(text: string): string {
  const m = text.match(/^(?:my\s+)?([a-zA-Z0-9 _-]{2,30}?)\s+(?:is|are|=)\s+/i);
  if (m) return m[1].trim().toLowerCase().replace(/\s+/g, "_");
  const words = text.toLowerCase().match(/[a-z0-9]+/g) ?? [];
  return words.slice(0, 3).join("_") || "note";
}

export function tryMemoryIntent(
  text: string,
  facts: MemoryFact[],
): { reply: string; newFact?: MemoryFact } | null {
  const stripped = text.trim();
  const low = stripped.toLowerCase().replace(/[.?!]+$/, "").trim();

  const remMatch = stripped.match(
    /^(?:please\s+)?(?:remember|yaad\s+rakho|yaad\s+rakhna|note\s+karo)\s+(?:that\s+|this\s+)?(.+)/i,
  );
  if (remMatch) {
    const val = remMatch[1].trim().replace(/[.!?]+$/, "").trim();
    if (val) {
      const rec: MemoryFact = {
        category: "personal",
        topic: deriveTopic(val),
        value: val,
      };
      return {
        reply: `Noted (${rec.category}/${rec.topic}): ${rec.value}`,
        newFact: rec,
      };
    }
  }

  const nameMatch =
    stripped.match(/\bmy name is\s+(.+?)[.?!]*\s*$/i) ??
    stripped.match(/\bmera naam\s+(.+?)\s+hai\b/i);
  if (nameMatch) {
    const name = nameMatch[1].trim();
    if (name) {
      const rec: MemoryFact = {
        category: "personal",
        topic: "name",
        value: name,
      };
      return {
        reply: `Noted — your name is ${name}.`,
        newFact: rec,
      };
    }
  }

  const askMyMatch =
    low.match(/\bwhat(?:'s| is|s)\s+my\s+(.+)/) ??
    low.match(/\bkya\s+(?:hai|tha|thi)\s+mer[aei]\s+(.+)/) ??
    low.match(/\bwhat did i (?:tell you|say)\s+(?:about\s+)?(.+)/);
  if (askMyMatch) {
    const topic = askMyMatch[1].trim();
    const qTokens = new Set(topic.toLowerCase().match(/[a-z0-9]{2,}/g) ?? []);
    const matched = facts.filter((f) => {
      const hay = `${f.topic} ${f.value}`.toLowerCase();
      for (const t of qTokens) {
        if (hay.includes(t)) return true;
      }
      return false;
    });
    if (matched.length === 0) {
      return { reply: `I don't have anything saved about '${topic}'.` };
    }
    return {
      reply:
        "Here's what I remember:\n" +
        matched.slice(0, 3).map((f) => `- ${f.value}`).join("\n"),
    };
  }

  if (/\b(what|kya)\b/.test(low) && /\b(remember|yaad)\b/.test(low)) {
    if (facts.length === 0) {
      return { reply: "I don't have any memories saved for you yet." };
    }
    return {
      reply:
        "Things I remember about you:\n" +
        facts
          .slice(0, 15)
          .map((f) => `- [${f.category}] ${f.topic}: ${f.value}`)
          .join("\n"),
    };
  }

  return null;
}
