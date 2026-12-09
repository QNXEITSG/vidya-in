import { describe, expect, it } from "vitest";
import {
  GINI_STARTER_PROMPTS,
  resolveOfflineFallback,
  sanitizeGiniText,
} from "./offline-fallback";

describe("GINI offline fallback", () => {
  it("answers all four starter prompts cleanly", () => {
    for (const prompt of GINI_STARTER_PROMPTS) {
      const res = resolveOfflineFallback(prompt);
      expect(res.matched).toBe(true);
      expect(res.text.length).toBeGreaterThan(0);
    }
  });

  it("evaluates exact arithmetic for (128 * 45) / 12 + 37 = 517", () => {
    const res = resolveOfflineFallback("Calculate (128 * 45) / 12 + 37");
    expect(res.kind).toBe("math");
    expect(res.text).toContain("517");
  });

  it("returns polite unavailable notice for arbitrary open-ended questions offline", () => {
    const res = resolveOfflineFallback("Explain quantum chromodynamics in detail");
    expect(res.matched).toBe(false);
    expect(res.kind).toBe("unavailable");
    expect(res.text.toLowerCase()).toContain("unavailable");
  });

  it("strips unsafe control chars while preserving newlines", () => {
    expect(sanitizeGiniText("Hello\u0000\u0007\nWorld")).toBe("Hello\nWorld");
  });
});
