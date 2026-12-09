import { describe, expect, it } from "vitest";
import { validateContactInput } from "./contact-validation";

describe("validateContactInput", () => {
  it("accepts a valid submission", () => {
    const res = validateContactInput({
      name: "Ananya Verma",
      email: "ananya@example.com",
      message: "Really enjoying TYPE.IN on mobile, wanted to share feedback.",
      website: "",
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.honeypotTriggered).toBe(false);
    }
  });

  it("flags honeypot field without exposing validation errors", () => {
    const res = validateContactInput({
      name: "Bot",
      email: "bot@spam.example",
      message: "short",
      website: "https://spam.example",
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.honeypotTriggered).toBe(true);
    }
  });

  it("rejects invalid email and short message", () => {
    const res = validateContactInput({
      name: "A",
      email: "not-an-email",
      message: "hi",
    });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.errors.name).toBeDefined();
      expect(res.errors.email).toBeDefined();
      expect(res.errors.message).toBeDefined();
    }
  });
});
