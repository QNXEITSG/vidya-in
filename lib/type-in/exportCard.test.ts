import { describe, expect, it } from "vitest";
import { sanitizeExportFilename } from "./exportCard";

describe("TYPE.IN export filename sanitizer", () => {
  it("uses letters, digits, and hyphens from first words only", () => {
    expect(
      sanitizeExportFilename("Midnight Rain: Draft #2! / Notes\nSecond line"),
    ).toBe("midnight-rain-draft-2.jpg");
  });

  it("falls back cleanly when input has only symbols", () => {
    expect(sanitizeExportFilename("...***///")).toBe("type-in-note.jpg");
  });
});
