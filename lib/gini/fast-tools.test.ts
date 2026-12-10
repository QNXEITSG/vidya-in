import { describe, expect, it } from "vitest";
import { tryFastpath, tryMath, tryMemoryIntent } from "./fast-tools";

describe("GINI fast_tools", () => {
  it("handles greetings and VIDYA overview queries via fastpath", () => {
    const reply = tryFastpath("Hello!");
    expect(reply).toContain("GINI here");

    expect(tryFastpath("What is VIDYA?")).toContain("VIDYA");
    expect(tryFastpath("Tell me about TYPE.IN and the projects")).toContain("TYPE.IN");
    expect(tryFastpath("How does Sangeet Jam work?")).toContain("Sangeet");
  });

  it("evaluates exact arithmetic without eval", () => {
    expect(tryMath("Calculate (128 * 45) / 12 + 37")).toBe("The result is 517.");
    expect(tryMath("what is 15 plus 27?")).toBe("The result is 42.");
    expect(tryMath("10 / 0")).toBeNull();
    expect(tryMath("hello world")).toBeNull();
  });

  it("handles remember and recall memory intents", () => {
    const remembered = tryMemoryIntent("remember my favorite editor is Neovim", []);
    expect(remembered?.newFact).toEqual({
      category: "personal",
      topic: "favorite_editor",
      value: "my favorite editor is Neovim",
    });

    const recalled = tryMemoryIntent("what is my favorite editor?", [
      { category: "personal", topic: "favorite_editor", value: "Neovim" },
    ]);
    expect(recalled?.reply).toContain("Neovim");

    expect(tryFastpath("what is the time right now?")).toBeTruthy();
    expect(tryFastpath("bye")).toBeNull();
  });
});
