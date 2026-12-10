/**
 * CALCULATOR math engine — deterministic, library-backed computation.
 *
 * No AI anywhere: every answer and every displayed step is produced by
 * mathjs / nerdamer, so each line can be verified by hand.
 *
 * Supported problem kinds:
 *   arithmetic      2 + 3 * 4, sqrt(144), (2+3)*4
 *   percentage      15% of 80
 *   combinatorics   5 choose 2, choose(6, 3)
 *   equation        solve x^2 - 5x + 6 = 0   (also any input with "=")
 *   equality        2 + 2 = 4                (no variables on either side)
 *   derivative      derivative of sin(x), d/dx x^3
 *   integral        integrate x^2, integrate cos(x) dx
 *   simplification  simplify (x^2-1)/(x-1), or any symbolic expression
 */

import {
  derivative,
  factorial,
  format,
  type MathNode,
  parse,
  simplify,
} from "mathjs";
import nerdamer from "nerdamer";
import "nerdamer/Algebra.js";
import "nerdamer/Calculus.js";
import "nerdamer/Solve.js";

import { validateMathSyntax } from "./syntax";

export type MathOutcome =
  | { ok: true; kind: string; answer: string; steps: string[] }
  | { ok: false; error: string; position?: number };

const MAX_INPUT = 300;

const HINT =
  "Try: 2 + 3 * 4 · 15% of 80 · 5 choose 2 · solve x^2 - 5x + 6 = 0 · derivative of sin(x) · integrate x^2";

/** Symbols that are functions/constants, not variables. */
const KNOWN_SYMBOLS = new Set([
  "sin", "cos", "tan", "asin", "acos", "atan", "sinh", "cosh", "tanh",
  "log", "log2", "log10", "sqrt", "cbrt", "abs", "exp", "floor", "ceil",
  "round", "min", "max", "pow", "sign", "combinations", "permutations",
  "factorial", "gcd", "lcm", "pi", "e", "i", "phi", "tau", "Infinity", "NaN",
]);

/** Operator precedence for choosing which constant sub-expression to reduce next. */
const PREC: Record<string, number> = {
  "!": 6, "^": 5, "*": 4, "/": 4, "%": 4, "+": 3, "-": 3,
};

const fmt = (v: unknown): string =>
  format(v as never, { precision: 12, lowerExp: -9, upperExp: 15 });

/** Display helper: 1.99999999999 → 2 so intermediate steps stay consistent
 *  with the exact final answer. Purely cosmetic — the answer itself is
 *  always computed from the original expression. */
function snapDisplay(v: unknown): unknown {
  if (typeof v === "number" && Number.isFinite(v) && v !== 0) {
    const r = Math.round(v);
    if (Math.abs(v - r) <= 1e-10 * Math.max(1, Math.abs(v))) return r;
  }
  return v;
}

const parseError = (): MathOutcome => ({
  ok: false,
  error: `Couldn't understand that. ${HINT}`,
});

/* ── normalization ─────────────────────────────────────────────── */

function normalize(raw: string): { text: string } | { error: string; position?: number } {
  let t = raw.trim();
  if (!t) return { error: `Enter a math problem. ${HINT}` };
  if (t.length > MAX_INPUT) {
    return { error: `Input too long — please keep it under ${MAX_INPUT} characters.` };
  }
  // unicode operators → ascii
  t = t
    .replace(/[\u00d7\u22c5\u2219]/g, "*")
    .replace(/[\u00f7\u2215]/g, "/")
    .replace(/[\u2212\u2013\u2014]/g, "-")
    .replace(/\u2248/g, "=")
    // superscripts → powers
    .replace(/\u2070/g, "^0").replace(/\u00b9/g, "^1").replace(/\u00b2/g, "^2")
    .replace(/\u00b3/g, "^3").replace(/\u2074/g, "^4").replace(/\u2075/g, "^5")
    .replace(/\u2076/g, "^6").replace(/\u2077/g, "^7").replace(/\u2078/g, "^8")
    .replace(/\u2079/g, "^9");
  // thousands separators: 1,000 → 1000 (four-digit lookahead keeps choose(5,2) intact)
  t = t.replace(/(\d),(\d{3})(?!\d)/g, "$1$2");
  const badMatch = t.match(/[<>{}$;\\|`~@#&_'"]/);
  if (badMatch && typeof badMatch.index === "number") {
    return {
      error: `Unsupported characters at position ${badMatch.index + 1}. Use numbers, letters, + - * / ^ ( ) = % and !.`,
      position: badMatch.index + 1,
    };
  }
  const syntax = validateMathSyntax(t);
  if (syntax) {
    return {
      error: `Couldn't understand that (${syntax.message}). ${HINT}`,
      position: syntax.position,
    };
  }
  return { text: t };
}

/** Unknown variable names in an expression (function names don't count). */
function unknownVars(expr: string): string[] {
  try {
    const vars = new Set<string>();
    parse(expr).forEach(function walk(node) {
      const n = node as unknown as { type: string; name?: string };
      if (n.type === "SymbolNode" && n.name && !KNOWN_SYMBOLS.has(n.name.toLowerCase())) {
        // mathjs parses "sin" itself as a SymbolNode inside a FunctionNode;
        // only treat it as a variable when it is NOT the function position
        vars.add(n.name);
      }
      node.forEach(walk);
    });
    return [...vars];
  } catch {
    return [];
  }
}

/* ── arithmetic with stepwise reduction ────────────────────────── */

type Reducible = {
  apply: (replacement: MathNode) => void;
  isRoot: boolean;
  node: MathNode & { op?: string; fn?: unknown; args?: MathNode[] };
  prec: number;
};

function findReduction(root: MathNode): Reducible | null {
  let best: Reducible | null = null;
  const visit = (n: MathNode, apply: (r: MathNode) => void, isRoot: boolean) => {
    // children first, so innermost parts reduce before their parents
    n.forEach((child, key, p) => {
      const childApply = (r: MathNode) => {
        if (!p) return;
        if (key === "content") {
          (p as unknown as { content: MathNode }).content = r;
        } else if (typeof key === "string" && key.startsWith("args[")) {
          const idx = Number(key.slice(5, -1));
          const args = (p as unknown as { args: MathNode[] }).args;
          if (Array.isArray(args)) args[idx] = r;
        }
      };
      visit(child, childApply, false);
    });
    const m = n as Reducible["node"];
    const args = m.args;
    if (Array.isArray(args) && args.length > 0 && args.every((a) => a.type === "ConstantNode")) {
      let prec: number;
      if (typeof m.op === "string") {
        prec = PREC[m.op] ?? 0;
      } else if (m.fn) {
        prec = 4.5; // function calls on numbers, e.g. sin(2), sqrt(144)
      } else {
        return;
      }
      if (!best || prec > best.prec) best = { apply, isRoot, node: m, prec };
    }
  };
  visit(root, () => undefined, true);
  return best;
}

/** Strip parentheses around bare constants — "(5)" is just 5, and leaving
 *  it wrapped would hide the parent operator from the next reduction. */
function unwrapConstants(n: MathNode): MathNode {
  return n.transform((node) => {
    const p = node as unknown as {
      type?: string;
      content?: MathNode & { type?: string };
    };
    if (p.type === "ParenthesisNode" && p.content?.type === "ConstantNode") {
      return p.content;
    }
    return node;
  });
}

function stepwise(expr: string, finalValue: string): string[] {
  const steps: string[] = [];
  const seen = new Set<string>();
  try {
    let tree = parse(expr);
    for (let i = 0; i < 60; i++) {
      const found = findReduction(tree);
      if (!found) break;
      let value: unknown;
      try {
        value = found.node.evaluate();
      } catch {
        break;
      }
      if (typeof value === "number" && !Number.isFinite(value)) break;
      const snapped = snapDisplay(value);
      const line = `${found.node.toString({ parenthesis: "auto" })} = ${fmt(snapped)}`;
      if (!seen.has(line)) {
        seen.add(line);
        steps.push(line);
      }
      if (found.isRoot) break; // the whole expression just got reduced — done
      found.apply(parse(fmt(snapped)));
      tree = unwrapConstants(tree);
    }
  } catch {
    // step display is best-effort; the answer itself is still exact
  }
  if (steps.length === 0) steps.push(`${expr} = ${finalValue}`);
  return steps;
}

function doArithmetic(expr: string, kind = "Arithmetic"): MathOutcome {
  try {
    const value = parse(expr).evaluate();
    if (typeof value === "object" && value !== null && "im" in (value as Record<string, unknown>)) {
      const rendered = fmt(value);
      return {
        ok: true,
        kind: "Complex arithmetic",
        answer: rendered,
        steps: [
          `Evaluate over complex numbers (i² = -1)`,
          `${expr} = ${rendered}`,
        ],
      };
    }
    if (typeof value === "number" && !Number.isFinite(value)) {
      if (Number.isNaN(value)) {
        return { ok: false, error: "Result is undefined (indeterminate form such as 0/0)." };
      }
      if (/\/\s*0(?:\D|$)/.test(expr)) {
        return { ok: false, error: "Division by zero is undefined." };
      }
      return { ok: false, error: "Result overflows finite IEEE-754 floating-point range." };
    }
    return { ok: true, kind, answer: fmt(value), steps: stepwise(expr, fmt(value)) };
  } catch {
    return parseError();
  }
}

/* ── combinatorics ─────────────────────────────────────────────── */

function doChoose(nStr: string, kStr: string): MathOutcome {
  const n = Number(nStr.trim());
  const k = Number(kStr.trim());
  if (!Number.isInteger(n) || !Number.isInteger(k) || n < 0 || k < 0) {
    return { ok: false, error: "C(n, k) needs two whole numbers: e.g. 5 choose 2." };
  }
  if (k > n) return { ok: false, error: "For C(n, k), k must be at most n." };
  if (n > 170) return { ok: false, error: "C(n, k): n is too large (max 170)." };
  const fn = factorial(n) as number;
  const fk = factorial(k) as number;
  const fnk = factorial(n - k) as number;
  const answer = fn / (fk * fnk);
  return {
    ok: true,
    kind: "Combinatorics",
    answer: fmt(answer),
    steps: [
      `C(${n}, ${k}) = ${n}! / (${k}! × (${n} − ${k})!)`,
      `${n}! = ${fmt(fn)},  ${k}! = ${fmt(fk)},  (${n} − ${k})! = ${fmt(fnk)}`,
      `= ${fmt(fn)} / (${fmt(fk)} × ${fmt(fnk)})`,
      `= ${fmt(fn)} / ${fmt(fk * fnk)} = ${fmt(answer)}`,
    ],
  };
}

/* ── calculus (mathjs derivative + nerdamer integral) ──────────── */

function doDerivative(expr: string, v: string): MathOutcome {
  try {
    const parsed = parse(expr);
    const raw = derivative(parsed, v);
    const simplified = simplify(raw);
    const rawStr = raw.toString();
    const simpStr = simplified.toString();
    const steps = [
      `f(${v}) = ${parsed.toString()}`,
      `Differentiate with respect to ${v}`,
      `f'(${v}) = ${rawStr}`,
    ];
    if (simpStr !== rawStr) steps.push(`f'(${v}) = ${simpStr}`);
    // numeric spot-check: slope from the derivative vs difference quotient
    try {
      const h = 1e-5;
      const x0 = 1.7;
      const fx = (x: number) => parsed.evaluate({ [v]: x }) as number;
      const slope = (fx(x0 + h) - fx(x0 - h)) / (2 * h);
      const claimed = simplified.evaluate({ [v]: x0 }) as number;
      if (
        Number.isFinite(slope) && Number.isFinite(claimed) &&
        Math.abs(slope - claimed) <= 1e-3 * (1 + Math.abs(claimed))
      ) {
        steps.push(`Check: numeric slope at ${v} = ${x0} matches ✓`);
      }
    } catch {
      // non-numeric at sample point — skip the check line
    }
    return { ok: true, kind: "Derivative", answer: simpStr, steps };
  } catch {
    return {
      ok: false,
      error: `Couldn't differentiate that. Polynomials and sin, cos, tan, e^x, ln(x) work best. ${HINT}`,
    };
  }
}

function doIntegral(expr: string, v: string): MathOutcome {
  let antiderivative: string;
  try {
    antiderivative = nerdamer(`integrate(${expr}, ${v})`).toString();
  } catch {
    return {
      ok: false,
      error: `Couldn't integrate that analytically. Polynomials and sin(x), cos(x), e^x work best. ${HINT}`,
    };
  }
  const steps = [
    `f(${v}) = ${expr}`,
    `Integrate with respect to ${v}`,
    `F(${v}) = ${antiderivative} + C`,
  ];
  // numeric spot-check: d/dv F(v) should reproduce f(v) at sample points
  try {
    const F = nerdamer(antiderivative);
    const f = parse(expr);
    const points = [0.7, 1.3, 2.1];
    let verified = true;
    const Fv = F.buildFunction([v]);
    for (const x0 of points) {
      const fVal = f.evaluate({ [v]: x0 }) as number;
      const Fprime = Number(Fv(x0 + 1e-5) - Fv(x0 - 1e-5)) / 2e-5;
      if (!Number.isFinite(fVal) || !Number.isFinite(Fprime) ||
          Math.abs(Fprime - fVal) > 1e-3 * (1 + Math.abs(fVal))) {
        verified = false;
        break;
      }
    }
    if (verified) steps.push("Check: d/dv F(v) matches f(v) at sample points ✓");
  } catch {
    // skip the check line when the antiderivative can't be sampled
  }
  return { ok: true, kind: "Integral", answer: `${antiderivative} + C`, steps };
}

/* ── equations (nerdamer) ──────────────────────────────────────── */

/** Split "2,3" or "(1+sqrt(5))/2,(1-sqrt(5))/2" on top-level commas. */
function splitTopLevel(s: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let cur = "";
  for (const ch of s) {
    if (ch === "(" || ch === "[") depth++;
    else if (ch === ")" || ch === "]") depth--;
    if (ch === "," && depth === 0) {
      out.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

function doSolve(lhs: string, rhs: string): MathOutcome {
  const vars = [...new Set([...unknownVars(lhs), ...unknownVars(rhs)])];
  if (vars.length === 0) vars.push("x");
  if (vars.length > 1) {
    return {
      ok: false,
      error: `Please use one variable only (found ${vars.join(", ")}). Rename to x and try again.`,
    };
  }
  const v = vars[0];
  let std: string;
  let solutions: string[];
  try {
    std = nerdamer(`expand(${lhs}-(${rhs}))`).toString();
    const solStr = nerdamer(`solve(${lhs}=(${rhs}), ${v})`).toString().trim();
    const inner =
      solStr.startsWith("[") && solStr.endsWith("]") ? solStr.slice(1, -1) : solStr;
    solutions = inner.length === 0 ? [] : splitTopLevel(inner);
  } catch {
    return {
      ok: false,
      error: `Couldn't solve that equation. Linear and quadratic equations in ${v} work best. ${HINT}`,
    };
  }
  const steps = [`Equation: ${lhs} = ${rhs}`, `Move everything to one side: ${std} = 0`];
  try {
    const factored = nerdamer(`factor(${std})`).toString();
    if (factored !== std && factored.length < std.length) {
      steps.push(`Factor: ${factored} = 0`);
    }
  } catch {
    // factoring is best-effort
  }
  if (solutions.length === 0) {
    steps.push("No real solutions found.");
    return { ok: true, kind: "Equation", answer: "No real solutions", steps };
  }
  const isComplex = solutions.some((s) => /i(?![a-z])/i.test(s));
  for (const s of solutions) steps.push(`${v} = ${s}`);
  return {
    ok: true,
    kind: "Equation",
    answer: isComplex
      ? `Complex solutions: ${solutions.map((s) => `${v} = ${s}`).join(", ")}`
      : solutions.map((s) => `${v} = ${s}`).join(",  "),
    steps,
  };
}

/** Numeric equality like 2 + 2 = 4 (no variables). */
function doEquality(lhs: string, rhs: string): MathOutcome {
  try {
    const lv = parse(lhs).evaluate();
    const rv = parse(rhs).evaluate();
    for (const x of [lv, rv]) {
      if (typeof x === "number" && !Number.isFinite(x)) {
        return { ok: false, error: "Division by zero is undefined." };
      }
    }
    const equal = String(lv) === String(rv);
    return {
      ok: true,
      kind: "Equality check",
      answer: equal ? "True" : "False",
      steps: [
        `Left side: ${lhs} = ${fmt(lv)}`,
        `Right side: ${rhs} = ${fmt(rv)}`,
        equal
          ? `True — both sides equal ${fmt(lv)}.`
          : `False — ${fmt(lv)} ≠ ${fmt(rv)}.`,
      ],
    };
  } catch {
    return parseError();
  }
}

function doSimplify(expr: string): MathOutcome {
  try {
    const parsed = parse(expr);
    const simplified = simplify(parsed);
    const answer = simplified.toString();
    return {
      ok: true,
      kind: "Simplification",
      answer,
      steps: [`Expression: ${parsed.toString()}`, `Simplified: ${answer}`],
    };
  } catch {
    return parseError();
  }
}

/* ── main entry ────────────────────────────────────────────────── */

export function solveMath(raw: string): MathOutcome {
  const norm = normalize(raw);
  if ("error" in norm) return { ok: false, error: norm.error, position: norm.position };
  let t = norm.text;

  // explicit task keywords
  let m = t.match(
    /^(?:find\s+)?(?:the\s+)?derivative\s+of\s+(.+?)(?:\s+with\s+respect\s+to\s+([a-z]))?$/i,
  ) ?? t.match(/^(?:differentiate|d\/dx)\s*\(?(.+?)\)?$/i);
  if (m) return doDerivative(m[1], (m[2] ?? "x").toLowerCase());

  m = t.match(/^(?:integrate|integral\s+of)\s+(.+)$/i);
  if (m) {
    let body = m[1];
    let v = "x";
    const wrt = body.match(/\s+with\s+respect\s+to\s+([a-z])$/i);
    if (wrt) {
      v = wrt[1].toLowerCase();
      body = body.slice(0, wrt.index).trim();
    }
    const dx = body.match(/\s*d([a-z])$/i);
    if (dx) {
      v = dx[1].toLowerCase();
      body = body.slice(0, dx.index).trim();
    }
    return doIntegral(body, v);
  }

  m = t.match(/^([^=]+?)\s*%\s*of\s*([^=]+)$/i);
  if (m) return doArithmetic(`(${m[1]}/100)*(${m[2]})`, "Percentage");

  m = t.match(/^(.+?)\s+choose\s+(.+)$/i);
  if (m) return doChoose(m[1], m[2]);

  m = t.match(/^choose\s*\(\s*(\d+)\s*,\s*(\d+)\s*\)$/i);
  if (m) return doChoose(m[1], m[2]);

  m = t.match(/^(?:simplify|expand)\s+(.+)$/i);
  if (m) return doSimplify(m[1]);

  // polite prefixes ("what is …", "calculate …")
  for (let i = 0; i < 3; i++) {
    const stripped = t.match(
      /^(?:what\s+is|what's|whats|calculate|compute|evaluate|find(?:\s+the\s+value\s+of)?)\s+(.+)$/i,
    );
    if (!stripped) break;
    t = stripped[1];
  }

  // "solve (for x:) …" — strip the keyword before equation handling
  m = t.match(/^solve\s+(?:for\s+[a-z]\s*[:,]?\s*)?(.+)$/i);
  if (m) t = m[1];

  if (t.includes("=")) {
    const parts = t.split("=");
    if (parts.length !== 2 || !parts[0].trim() || !parts[1].trim()) {
      return { ok: false, error: "Please write exactly one equation, e.g. solve x - 3 = 7." };
    }
    const [lhs, rhs] = parts.map((p) => p.trim());
    const hasVars = unknownVars(lhs).length + unknownVars(rhs).length > 0;
    return hasVars ? doSolve(lhs, rhs) : doEquality(lhs, rhs);
  }

  // a lone alphabetic token ("hello", "x") has nothing to compute
  if (!/\d|[+\-*/^%!(),]/.test(t) && /^[a-z]+$/i.test(t)) return parseError();

  // remaining: symbolic → simplify, numeric → arithmetic
  const hasVars = unknownVars(t).length > 0;
  if (hasVars) return doSimplify(t);
  return doArithmetic(t);
}
