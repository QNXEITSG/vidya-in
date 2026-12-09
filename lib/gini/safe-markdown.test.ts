import { describe, expect, it } from "vitest";
import {
  isSafeHref,
  parseSafeMarkdown,
  validateDocumentContent,
} from "./safe-markdown";

describe("GINI safe markdown & document validator", () => {
  it("parses code blocks, lists, bold, inline code, and safe links without raw HTML", () => {
    const blocks = parseSafeMarkdown([
      "**Summary** for [VIDYA](/lab) and [Evil](javascript:alert(1))",
      "",
      "- Item `one`",
      "- Item two",
      "",
      "```ts",
      "const x = 42;",
      "```",
    ].join("\n"));

    expect(blocks).toHaveLength(3);
    expect(blocks[0].type).toBe("paragraph");
    if (blocks[0].type === "paragraph") {
      const links = blocks[0].spans.filter((s) => s.type === "link");
      expect(links).toHaveLength(1);
    }
    expect(blocks[1].type).toBe("list");
    expect(blocks[2].type).toBe("code");
  });

  it("blocks dangerous URL schemes", () => {
    expect(isSafeHref("javascript:alert(1)")).toBe(false);
    expect(isSafeHref("data:text/html,<script>")).toBe(false);
    expect(isSafeHref("/privacy")).toBe(true);
    expect(isSafeHref("https://vidyainc.vercel.app")).toBe(true);
  });

  it("rejects NUL binary uploads and oversized payloads by content", () => {
    expect(validateDocumentContent(new Uint8Array([0x41, 0x00, 0x42])).ok).toBe(false);
    const big = new Uint8Array(300 * 1024).fill(65);
    expect(validateDocumentContent(big, 256 * 1024).ok).toBe(false);
    const okDoc = new TextEncoder().encode("# Notes\nAll good.");
    expect(validateDocumentContent(okDoc).ok).toBe(true);
  });
});
