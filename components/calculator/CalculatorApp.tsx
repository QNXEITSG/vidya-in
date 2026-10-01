"use client";

import { useState } from "react";
import { ArrowRight, Check, Copy, RotateCcw } from "lucide-react";
import { solveMath, type MathOutcome } from "@/lib/calculator/engine";

/**
 * CALCULATOR — the working math-reasoning app, a standalone project by
 * VIDYA. Same engine as the standalone vidya-calculator repo; served
 * inside the main site until that app has its own Vercel deployment.
 */
export default function CalculatorApp() {
  const [input, setInput] = useState("");
  const [outcome, setOutcome] = useState<MathOutcome | null>(null);
  const [copied, setCopied] = useState(false);

  function solve(text: string) {
    const t = text.trim();
    if (!t) return;
    setInput(t);
    setOutcome(solveMath(t));
    setCopied(false);
  }

  async function copySolution() {
    if (!outcome?.ok) return;
    const text = [
      `Problem: ${input}`,
      `Answer: ${outcome.answer}`,
      "",
      "Steps:",
      ...outcome.steps.map((s, i) => `${i + 1}. ${s}`),
    ].join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard unavailable — nothing to do
    }
  }

  return (
    <section className="px-6 py-16 md:px-12 md:py-20">
      <div className="mx-auto max-w-2xl">
        <h1 className="text-3xl font-bold tracking-[0.08em] text-charcoal md:text-4xl">
          CALCULATOR
        </h1>
        <div aria-hidden className="mt-3 h-[3px] w-16 bg-saffron" />
        <p className="mt-5 text-base leading-relaxed text-text-s md:text-lg">
          Math reasoning, step by step. Every answer is computed by a real
          math library — never guessed — and every step can be checked by
          hand.
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            solve(input);
          }}
          className="mt-8 flex gap-2"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="e.g. solve x² − 5x + 6 = 0"
            aria-label="Math problem"
            maxLength={300}
            className="h-11 min-w-0 flex-1 rounded-full border border-brdr bg-card px-4 text-[15px] text-charcoal outline-none transition-colors duration-150 placeholder:text-text-s focus:border-sage md:h-10"
          />
          <button type="submit" className="btn-primary shrink-0" aria-label="Solve">
            Solve
            <ArrowRight size={16} className="ml-1.5" />
          </button>
        </form>

        <section aria-live="polite" className="mt-8">
          {outcome && !outcome.ok && (
            <div className="step-in rounded-2xl border border-brdr bg-[var(--err-bg)] p-5">
              <p className="text-[15px] leading-relaxed text-[var(--err-text)]">
                {outcome.error}
              </p>
            </div>
          )}

          {outcome?.ok && (
            <div className="step-in rounded-2xl border border-brdr bg-card p-5 shadow-[0_2px_8px_rgba(0,0,0,0.06)] md:p-6">
              <div className="flex items-center justify-between gap-3">
                <span className="rounded-full bg-cream px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-text-s">
                  {outcome.kind}
                </span>
                <button
                  onClick={copySolution}
                  className="flex h-9 items-center gap-1.5 rounded-full border border-brdr px-3 text-[13px] text-charcoal transition-colors duration-150 hover:bg-surf2"
                >
                  {copied ? <Check size={14} /> : <Copy size={14} />}
                  {copied ? "Copied" : "Copy solution"}
                </button>
              </div>

              <p className="mt-4 text-xs font-semibold uppercase tracking-[0.12em] text-text-s">
                Answer
              </p>
              <p className="mt-1 break-words font-mono text-2xl font-bold text-charcoal">
                {outcome.answer}
              </p>

              <p className="mt-6 text-xs font-semibold uppercase tracking-[0.12em] text-text-s">
                Steps
              </p>
              <ol className="mt-2 space-y-2">
                {outcome.steps.map((s, i) => (
                  <li key={i} className="flex gap-3 text-[14px] leading-relaxed">
                    <span
                      aria-hidden
                      className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-cream text-[11px] font-bold text-sage-dk"
                    >
                      {i + 1}
                    </span>
                    <span className="break-words font-mono text-charcoal">{s}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </section>

        {outcome?.ok && (
          <div className="mt-6 text-center">
            <button
              onClick={() => {
                setInput("");
                setOutcome(null);
              }}
              className="btn-ghost"
            >
              <RotateCcw size={15} className="mr-1.5" />
              Clear
            </button>
          </div>
        )}

        <p className="mt-12 border-t border-brdr pt-6 text-[13px] text-text-s">
          A project by VIDYA. Computed locally in your browser — no data
          leaves your device.
        </p>
      </div>
    </section>
  );
}
