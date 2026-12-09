export type InlineSpan =
  | { type: "text"; text: string }
  | { type: "bold"; text: string }
  | { type: "code"; text: string }
  | { type: "link"; label: string; href: string };

export type MarkdownBlock =
  | { type: "paragraph"; spans: InlineSpan[] }
  | { type: "list"; items: InlineSpan[][] }
  | { type: "code"; lang: string; code: string };

/** Allow only safe https/http or same-origin relative URLs. */
export function isSafeHref(href: string): boolean {
  const trimmed = href.trim();
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function tokenizeInline(line: string): InlineSpan[] {
  const spans: InlineSpan[] = [];
  const tokenRe = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = tokenRe.exec(line)) !== null) {
    if (match.index > lastIndex) {
      spans.push({ type: "text", text: line.slice(lastIndex, match.index) });
    }
    const token = match[0];
    if (token.startsWith("**") && token.endsWith("**")) {
      spans.push({ type: "bold", text: token.slice(2, -2) });
    } else if (token.startsWith("`") && token.endsWith("`")) {
      spans.push({ type: "code", text: token.slice(1, -1) });
    } else {
      const linkMatch = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (linkMatch && isSafeHref(linkMatch[2])) {
        spans.push({ type: "link", label: linkMatch[1], href: linkMatch[2].trim() });
      } else {
        spans.push({ type: "text", text: token });
      }
    }
    lastIndex = tokenRe.lastIndex;
  }

  if (lastIndex < line.length) {
    spans.push({ type: "text", text: line.slice(lastIndex) });
  }
  return spans.length > 0 ? spans : [{ type: "text", text: line }];
}

/**
 * Pure React-friendly allowlist markdown parser — zero innerHTML or raw HTML injection.
 */
export function parseSafeMarkdown(input: string): MarkdownBlock[] {
  const clean = input.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
  const lines = clean.split(/\r?\n/);
  const blocks: MarkdownBlock[] = [];

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];

    // Fenced code block
    const fence = line.match(/^```([\w-]*)\s*$/);
    if (fence) {
      const lang = fence[1] || "text";
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !/^```\s*$/.test(lines[i])) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) i += 1;
      blocks.push({ type: "code", lang, code: codeLines.join("\n") });
      continue;
    }

    // Bullet list
    if (/^\s*[-*]\s+/.test(line)) {
      const items: InlineSpan[][] = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        items.push(tokenizeInline(lines[i].replace(/^\s*[-*]\s+/, "")));
        i += 1;
      }
      blocks.push({ type: "list", items });
      continue;
    }

    // Skip blank lines
    if (!line.trim()) {
      i += 1;
      continue;
    }

    // Paragraph lines until blank / list / code
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !/^```/.test(lines[i]) &&
      !/^\s*[-*]\s+/.test(lines[i])
    ) {
      paraLines.push(lines[i].replace(/^#{1,6}\s+/, ""));
      i += 1;
    }
    blocks.push({
      type: "paragraph",
      spans: tokenizeInline(paraLines.join(" ")),
    });
  }

  return blocks;
}

/** Strict content check for uploaded text documents (Stage 2 · G3). */
export function validateDocumentContent(bytes: Uint8Array, maxBytes = 256 * 1024): {
  ok: true;
  text: string;
} | {
  ok: false;
  error: string;
} {
  if (bytes.byteLength === 0) {
    return { ok: false, error: "File is empty." };
  }
  if (bytes.byteLength > maxBytes) {
    return {
      ok: false,
      error: `File exceeds the ${Math.round(maxBytes / 1024)} KB limit.`,
    };
  }
  for (let i = 0; i < Math.min(bytes.length, 4096); i += 1) {
    if (bytes[i] === 0) {
      return {
        ok: false,
        error: "Binary files are not supported — upload plain UTF-8 text (.txt, .md, .csv, .json).",
      };
    }
  }
  try {
    const decoder = new TextDecoder("utf-8", { fatal: true });
    const text = decoder.decode(bytes);
    return { ok: true, text };
  } catch {
    return { ok: false, error: "File is not valid UTF-8 text." };
  }
}
