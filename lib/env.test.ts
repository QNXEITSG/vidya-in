import { describe, expect, it } from "vitest";
import { assertValidEnvironment, validateEnvironment } from "./env";

describe("validateEnvironment", () => {
  it("passes when optional environment variables are unset or valid", () => {
    const res = validateEnvironment({
      SITE_URL: "https://vidyainc.vercel.app",
      NEXT_PUBLIC_SITE_URL: "https://vidyainc.vercel.app",
      GINI_SERVER_URL: "http://127.0.0.1:8000",
      GINI_RUNTIME: "ollama",
      GINI_NUM_GPU: "0",
    });
    expect(res).toEqual({ ok: true, errors: [] });
  });

  it("rejects malformed URLs, unknown GINI_RUNTIME, and negative GINI_NUM_GPU", () => {
    const res = validateEnvironment({
      SITE_URL: "not-a-url",
      CONTACT_WEBHOOK_URL: "ftp://invalid-scheme.example",
      GINI_RUNTIME: "unknown-engine",
      GINI_NUM_GPU: "-1",
    });
    expect(res.ok).toBe(false);
    expect(res.errors).toHaveLength(4);
    expect(() =>
      assertValidEnvironment({
        SITE_URL: "not-a-url",
      }),
    ).toThrow(/Invalid VIDYA environment configuration/);
  });
});
