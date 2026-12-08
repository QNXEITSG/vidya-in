import fs from "node:fs";
import path from "node:path";

export type LocalDocHit = {
  source: string;
  author: string;
  chapter: string;
  chunk: number;
  score: number;
  text: string;
};

const CHUNK_SIZE = 700;
const STOPWORDS = new Set([
  "what",
  "does",
  "say",
  "about",
  "from",
  "with",
  "that",
  "this",
  "have",
  "your",
  "mine",
  "there",
  "where",
  "when",
  "which",
  "they",
  "them",
  "into",
  "tell",
  "please",
  "meri",
  "mere",
  "notes",
  "note",
  "docs",
  "files",
  "file",
  "documents",
  "document",
]);

const NOTES_CUE_RE =
  /\b(my (notes|documents|docs|files)|in my (notes|documents|docs|files)|from my (notes|documents|docs|files)|according to my|notes|vault|project|vidya|type\.?in|sangeet|echofy|bio.?forge|planner|calculator|space)\b/i;

function resolveDocsDirs(): string[] {
  const dirs: string[] = [];
  if (process.env.GINI_DOCS_DIR?.trim()) {
    dirs.push(process.env.GINI_DOCS_DIR.trim());
  }
  // Sibling d:\vidya\gini\server\data\documents when running locally in the workspace
  dirs.push(path.resolve(process.cwd(), "..", "gini", "server", "data", "documents"));
  dirs.push(path.resolve(process.cwd(), "data", "documents"));
  return dirs.filter((d, i) => dirs.indexOf(d) === i);
}

export function countLocalDocs(): number {
  let count = 0;
  for (const dir of resolveDocsDirs()) {
    try {
      if (!fs.existsSync(dir)) continue;
      for (const entry of fs.readdirSync(dir)) {
        if (/\.(md|txt)$/i.test(entry)) count += 1;
      }
    } catch {
      // ignore unreadable directories
    }
  }
  return count;
}

export function searchLocalDocs(query: string, limit = 3): LocalDocHit[] {
  const rawTokens = new Set(query.toLowerCase().match(/[a-z0-9]{3,}/g) ?? []);
  const qTokens = [...rawTokens].filter((t) => !STOPWORDS.has(t));
  const explicitAsk = NOTES_CUE_RE.test(query);
  if (qTokens.length === 0 && !explicitAsk) return [];

  const scored: LocalDocHit[] = [];
  for (const dir of resolveDocsDirs()) {
    try {
      if (!fs.existsSync(dir)) continue;
      const files = fs
        .readdirSync(dir)
        .filter((f) => /\.(md|txt)$/i.test(f))
        .sort();
      for (const fname of files) {
        const full = path.join(dir, fname);
        if (!fs.statSync(full).isFile()) continue;
        const text = fs.readFileSync(full, "utf-8");
        for (let idx = 0; idx < text.length; idx += CHUNK_SIZE) {
          const chunk = text.slice(idx, idx + CHUNK_SIZE).trim();
          if (!chunk) continue;
          const low = chunk.toLowerCase();
          const score = qTokens.reduce((acc, t) => acc + (low.includes(t) ? 1 : 0), 0);
          if (score > 0 || (explicitAsk && qTokens.length === 0)) {
            const chunkIndex = Math.floor(idx / CHUNK_SIZE);
            scored.push({
              source: fname,
              author: "Local Document",
              chapter: `Section ${chunkIndex + 1}`,
              chunk: chunkIndex,
              score,
              text: chunk.slice(0, 500),
            });
          }
        }
      }
    } catch {
      // ignore unreadable directory
    }
  }

  scored.sort((a, b) => b.score - a.score);
  const minScore = explicitAsk ? 1 : 2;
  return scored
    .filter((h) => h.score >= minScore || (explicitAsk && qTokens.length === 0))
    .slice(0, limit);
}
