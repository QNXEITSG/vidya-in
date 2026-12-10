import { describe, expect, it } from "vitest";
import { parse } from "mathjs";
import { type MathOutcome, solveMath } from "./engine";

const ok = (r: MathOutcome) => {
  if (!r.ok) throw new Error(`expected ok, got error: ${r.error}`);
  return r;
};
const err = (r: MathOutcome) => {
  if (r.ok) throw new Error(`expected error, got answer: ${r.answer}`);
  return r;
};
const squash = (s: string) => s.replace(/\s+/g, "");

describe("arithmetic", () => {
  it("respects precedence and shows the reduction step", () => {
    const r = ok(solveMath("2 + 3 * 4"));
    expect(r.kind).toBe("Arithmetic");
    expect(r.answer).toBe("14");
    expect(r.steps.map(squash)).toContain("3*4=12");
  });

  it("handles parentheses and continues reducing afterwards", () => {
    const r = ok(solveMath("(2 + 3) * 4"));
    expect(r.answer).toBe("20");
    expect(r.steps).toEqual(["2 + 3 = 5", "5 * 4 = 20"]);
  });

  it("divides to decimals", () => {
    expect(ok(solveMath("10 / 4")).answer).toBe("2.5");
  });

  it("computes powers", () => {
    expect(ok(solveMath("2 ^ 10")).answer).toBe("1024");
  });

  it("formats floating point cleanly", () => {
    expect(ok(solveMath("0.1 + 0.2")).answer).toBe("0.3");
  });

  it("reduces function calls like sqrt(144)", () => {
    const r = ok(solveMath("sqrt(144)"));
    expect(r.answer).toBe("12");
    expect(r.steps.map(squash)).toContain("sqrt(144)=12");
  });

  it("shows each reduction step exactly once", () => {
    const r = ok(solveMath("2 + 3 * 4"));
    expect(r.steps).toEqual(["3 * 4 = 12", "2 + 12 = 14"]);
  });

  it("does not loop on a single-node reduction like sqrt(144)", () => {
    const r = ok(solveMath("sqrt(144)"));
    expect(r.steps).toEqual(["sqrt(144) = 12"]);
  });

  it("strips thousands separators", () => {
    expect(ok(solveMath("1,000 + 5")).answer).toBe("1005");
  });

  it("strips polite prefixes", () => {
    expect(ok(solveMath("what is 6 * 7")).answer).toBe("42");
  });

  it("rejects division by zero", () => {
    expect(err(solveMath("10 / 0")).error).toMatch(/division by zero/i);
  });
});

describe("percentage", () => {
  it("computes X% of Y", () => {
    const r = ok(solveMath("15% of 80"));
    expect(r.kind).toBe("Percentage");
    expect(r.answer).toBe("12");
    expect(r.steps.map(squash)).toContain("15/100=0.15");
  });
});

describe("combinatorics", () => {
  it("computes n choose k from words", () => {
    const r = ok(solveMath("5 choose 2"));
    expect(r.kind).toBe("Combinatorics");
    expect(r.answer).toBe("10");
  });

  it("computes choose(n, k) notation", () => {
    expect(ok(solveMath("choose(6, 3)")).answer).toBe("20");
  });

  it("rejects k greater than n", () => {
    expect(err(solveMath("3 choose 5")).error).toMatch(/at most n/i);
  });
});

describe("equality", () => {
  it("verifies a true numeric equality", () => {
    const r = ok(solveMath("2 + 2 = 4"));
    expect(r.kind).toBe("Equality check");
    expect(r.answer).toBe("True");
  });

  it("verifies a false numeric equality", () => {
    expect(ok(solveMath("2 + 2 = 5")).answer).toBe("False");
  });
});

describe("derivatives", () => {
  it("differentiates x^2", () => {
    const r = ok(solveMath("derivative of x^2"));
    expect(r.kind).toBe("Derivative");
    expect(parse(r.answer).evaluate({ x: 3 })).toBe(6);
  });

  it("differentiates sin(x)", () => {
    const r = ok(solveMath("derivative of sin(x)"));
    expect(parse(r.answer).evaluate({ x: 0.5 })).toBeCloseTo(Math.cos(0.5), 9);
  });

  it("differentiates polynomials via d/dx", () => {
    const r = ok(solveMath("d/dx (x^3 + 2x)"));
    expect(parse(r.answer).evaluate({ x: 2 })).toBe(14);
  });

  it("includes a numeric verification line when checkable", () => {
    const r = ok(solveMath("derivative of x^2"));
    expect(r.steps.some((s) => /Check:/.test(s))).toBe(true);
  });
});

describe("integrals", () => {
  it("integrates x^2", () => {
    const r = ok(solveMath("integrate x^2"));
    expect(r.kind).toBe("Integral");
    expect(r.answer).toMatch(/\+\s*C$/);
    const anti = r.answer.replace(/\+\s*C$/, "").trim();
    expect(parse(anti).evaluate({ x: 3 })).toBeCloseTo(9, 9);
  });

  it("integrates cos(x) dx", () => {
    const r = ok(solveMath("integrate cos(x) dx"));
    const anti = r.answer.replace(/\+\s*C$/, "").trim();
    expect(parse(anti).evaluate({ x: Math.PI / 2 })).toBeCloseTo(1, 9);
  });
});

describe("equations", () => {
  it("solves a linear equation", () => {
    const r = ok(solveMath("solve x - 3 = 7"));
    expect(r.kind).toBe("Equation");
    expect(r.answer.replace(/\s/g, "")).toMatch(/x=10/);
  });

  it("solves a quadratic with two roots", () => {
    const r = ok(solveMath("solve x^2 - 5x + 6 = 0"));
    const a = r.answer.replace(/\s/g, "");
    expect(a).toMatch(/x=2/);
    expect(a).toMatch(/x=3/);
  });

  it("solves with a negative root", () => {
    expect(ok(solveMath("solve 2x + 4 = 0")).answer.replace(/\s/g, "")).toMatch(/x=-2/);
  });

  it("reports non-real or complex roots honestly", () => {
    const r = ok(solveMath("solve x^2 + 1 = 0"));
    expect(/no real|complex/i.test(r.answer)).toBe(true);
  });

  it("strips the solve keyword and optional for-x clause", () => {
    expect(ok(solveMath("solve for x: 2x = 6")).answer.replace(/\s/g, "")).toMatch(/x=3/);
  });

  it("rejects equations in two variables", () => {
    expect(err(solveMath("solve 2x + 3y = 7")).error).toMatch(/one variable/i);
  });
});

describe("simplification", () => {
  it("simplifies a rational expression", () => {
    const r = ok(solveMath("simplify (x^2 - 1)/(x - 1)"));
    expect(parse(r.answer).evaluate({ x: 5 })).toBe(6);
  });

  it("treats a bare symbolic expression as simplification", () => {
    const r = ok(solveMath("x^2 + 2x + 1"));
    expect(r.kind).toBe("Simplification");
    expect(parse(r.answer).evaluate({ x: 3 })).toBe(16);
  });
});

describe("invalid input", () => {
  it("rejects empty input", () => {
    expect(err(solveMath("")).error).toMatch(/enter a math problem/i);
  });

  it("rejects word soup", () => {
    expect(err(solveMath("hello")).error).toMatch(/couldn't understand/i);
  });

  it("rejects overlong input", () => {
    expect(err(solveMath("a".repeat(301))).error).toMatch(/too long/i);
  });

  it("rejects dangling operators", () => {
    const r = err(solveMath("2 +"));
    expect(r.error).toMatch(/couldn't understand/i);
    expect(r.position).toBe(3);
  });

  it("rejects unsupported characters", () => {
    const r = err(solveMath("2 + <script>"));
    expect(r.error).toMatch(/unsupported characters/i);
    expect(r.position).toBe(5);
  });
});

describe("extended coverage (Stage 2 C7)", () => {
  it("solves the 4 showcase sample expressions accurately", () => {
    expect(ok(solveMath("(128 * 45) / 12 + 37")).answer).toBe("517");
    expect(ok(solveMath("2x + 7 = 19")).answer.replace(/\s/g, "")).toMatch(/x=6/);
    const deriv = ok(solveMath("d/dx (x^3 + 4x)"));
    expect(parse(deriv.answer).evaluate({ x: 3 })).toBe(31);
    expect(ok(solveMath("sqrt(144) + 3^4")).answer).toBe("93");
  });

  it("handles nested arithmetic and functions", () => {
    const cases: Array<[string, string]> = [
      ["((2 + 3) * (4 + 5)) / 9", "5"],
      ["sqrt(abs(-16) + 9)", "5"],
      ["pow(2, 3) + max(4, 9, 2)", "17"],
      ["floor(7.9) + ceil(1.1)", "9"],
      ["round(3.6) * 2", "8"],
      ["log10(1000) + log2(8)", "6"],
      ["gcd(24, 36)", "12"],
      ["lcm(4, 6)", "12"],
      ["25% of 240", "60"],
      ["0% of 999", "0"],
      ["12.5% of 80", "10"],
      ["10 choose 0", "1"],
      ["10 choose 10", "1"],
      ["3! + 4!", "30"],
    ];
    for (const [expr, expected] of cases) {
      expect(ok(solveMath(expr)).answer).toBe(expected);
    }
  });

  it("handles equations, derivatives, integrals, complex values and overflows", () => {
    expect(ok(solveMath("5x - 10 = 15")).answer.replace(/\s/g, "")).toMatch(/x=5/);
    expect(ok(solveMath("solve x^2 - 9 = 0")).answer.replace(/\s/g, "")).toMatch(/3/);
    expect(ok(solveMath("derivative of cos(x)")).kind).toBe("Derivative");
    expect(ok(solveMath("derivative of x^4 - 2x^2")).steps.length).toBeGreaterThanOrEqual(3);
    expect(ok(solveMath("integrate 2x")).kind).toBe("Integral");
    expect(ok(solveMath("integrate sin(x) dx")).answer).toMatch(/\+\s*C$/);
    expect(ok(solveMath("sqrt(-1)")).answer).toContain("i");
    expect(err(solveMath("0 / 0")).error).toMatch(/undefined/i);
    expect(err(solveMath("10 ^ 400")).error).toMatch(/overflow/i);
    expect(err(solveMath("(2 + 3")).error).toMatch(/parenthesis/i);
    expect(err(solveMath("2 + 3)")).error).toMatch(/parenthesis/i);
  });

  it("handles trigonometric identities numerically at multiples of pi", () => {
    expect(ok(solveMath("sin(0) + cos(0)")).answer).toBe("1");
  });

  it("handles mixed percent and parentheses expressions", () => {
    expect(ok(solveMath("(200 * 15) / 100 + 25")).answer).toBe("55");
  });
});
