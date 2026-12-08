"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUp, Camera, ClipboardCopy } from "lucide-react";
import { solveMath, type MathOutcome } from "@/lib/calculator/engine";
import CameraCapture from "@/components/calculator/CameraCapture";

type Entry = { problem: string; outcome: MathOutcome };

const LAST_KEY = "vidya-calculator-last";

const EXAMPLE_PROBLEMS = [
  "(128 * 45) / 12 + 37",
  "2x + 7 = 19",
  "d/dx (x^3 + 4x)",
  "sqrt(144) + 3^4",
];

function saveLast(problem: string, outcome: MathOutcome) {
  try {
    if (outcome.ok) {
      localStorage.setItem(
        LAST_KEY,
        JSON.stringify({ problem, answer: outcome.answer, at: Date.now() }),
      );
    }
  } catch {
    // persistence is best-effort
  }
}

/**
 * CALCULATOR — GINI-style app page: dark, full-height, problem in /
 * worked answer out, composer docked at the bottom. No marketing copy.
 */
export default function CalculatorApp() {
  const [input, setInput] = useState("");
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(false);
  const [showCamera, setShowCamera] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [entries, loading]);

  function solve(text: string) {
    const q = text.trim();
    if (!q || loading) return;
    setLoading(true);
    const outcome = solveMath(q);
    setEntries((prev) => [...prev, { problem: q, outcome }]);
    saveLast(q, outcome);
    setInput("");
    if (inputRef.current) inputRef.current.style.height = "auto";
    setLoading(false);
  }

  async function copyEntry(e: Entry) {
    if (!e.outcome.ok) return;
    const text = [
      `Problem: ${e.problem}`,
      `Answer: ${e.outcome.answer}`,
      "",
      "Steps:",
      ...e.outcome.steps.map((s, i) => `${i + 1}. ${s}`),
    ].join("\n");
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // clipboard unavailable
    }
  }

  return (
    <div
      data-theme="dark"
      className="h-safe-screen flex flex-col bg-bg text-charcoal"
    >
      {/* Header — mirrors GINI */}
      <header className="flex items-center gap-3 border-b border-brdr py-4 pl-16 pr-5 md:pl-20">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="font-mono text-base font-bold tracking-[0.18em] text-charcoal">
              CALCULATOR
            </span>
            <span className="rounded-full border border-brdr bg-surf2 px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] text-sage">
              Offline
            </span>
          </div>
          <div className="font-mono text-[11px] text-text-s">
            Symbolic &amp; Numeric Math Reasoning
          </div>
        </div>
        <div className="ml-auto inline-flex items-center gap-2 rounded-full border border-brdr bg-surf2 px-3 py-1 font-mono text-[10px] text-text-s">
          <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-sage" />
          <span>Ready</span>
        </div>
      </header>

      {/* Solved problems */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-6 md:px-8">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
          {entries.length === 0 && (
            <>
              <div className="msg-in max-w-[85%] rounded-2xl border border-brdr bg-surf2 px-4 py-3 text-[15px] leading-relaxed text-charcoal">
                Enter an expression, algebraic equation, or derivative — or snap a photo for offline step-by-step math reasoning.
              </div>
              <div className="mt-1 flex flex-wrap gap-2">
                {EXAMPLE_PROBLEMS.map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => solve(sample)}
                    className="rounded-full border border-brdr bg-surf2 px-3.5 py-2 font-mono text-xs text-charcoal transition-colors duration-150 hover:border-sage hover:bg-bg"
                  >
                    {sample}
                  </button>
                ))}
              </div>
            </>
          )}
          {entries.map((e, i) => (
            <div key={i} className="flex flex-col gap-3">
              <div className="msg-in ml-auto max-w-[85%] rounded-2xl bg-sage px-4 py-3 text-[15px] leading-relaxed text-white">
                {e.problem}
              </div>
              {e.outcome.ok ? (
                <div className="msg-in max-w-[92%] rounded-2xl bg-surf2 px-4 py-3">
                  <div className="flex items-center justify-between gap-3">
                    <span className="rounded-full bg-bg px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-text-s">
                      {e.outcome.kind}
                    </span>
                    <button
                      onClick={() => copyEntry(e)}
                      aria-label="Copy solution"
                      className="grid h-8 w-8 place-items-center rounded-full border border-brdr text-charcoal transition-colors hover:bg-bg"
                    >
                      <ClipboardCopy size={14} />
                    </button>
                  </div>
                  <p className="mt-2 break-words font-mono text-xl font-bold text-charcoal">
                    {e.outcome.answer}
                  </p>
                  <ol className="mt-3 space-y-1.5">
                    {e.outcome.steps.map((s, si) => (
                      <li key={si} className="flex gap-2 text-[13px] leading-relaxed">
                        <span
                          aria-hidden
                          className="mt-0.5 grid h-[18px] w-[18px] shrink-0 place-items-center rounded-full bg-bg text-[10px] font-bold text-sage-dk"
                        >
                          {si + 1}
                        </span>
                        <span className="break-words font-mono text-charcoal">{s}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              ) : (
                <div className="msg-in max-w-[92%] rounded-2xl border border-[#5A3333] bg-[#33221F] px-4 py-3 text-[15px] text-[#E8A9A9]">
                  {e.outcome.error}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Composer — mirrors GINI */}
      <div className="border-t border-brdr px-4 py-3 pb-[calc(12px+env(safe-area-inset-bottom))] md:px-8">
        <div className="mx-auto flex w-full max-w-3xl items-end gap-2 rounded-3xl border border-brdr bg-surf2 px-3 py-2 transition-all duration-150 focus-within:border-sage focus-within:shadow-[0_0_0_3px_rgba(139,158,125,0.25)]">
          <button
            onClick={() => setShowCamera(true)}
            aria-label="Solve from a photo"
            className="mb-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-full text-text-s transition-colors duration-150 hover:bg-bg hover:text-charcoal"
          >
            <Camera size={19} />
          </button>
          <textarea
            ref={inputRef}
            rows={1}
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              const ta = e.target;
              ta.style.height = "auto";
              ta.style.height = `${Math.min(ta.scrollHeight, 120)}px`;
              ta.style.overflowY = ta.scrollHeight > 120 ? "auto" : "hidden";
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                solve(input);
              }
            }}
            placeholder="Solve math or snap a photo…"
            aria-label="Math problem"
            maxLength={300}
            className="max-h-[120px] min-w-0 flex-1 resize-none overflow-hidden bg-transparent py-2 text-[15px] leading-relaxed text-charcoal outline-none placeholder:text-text-s"
          />
          <button
            onClick={() => solve(input)}
            disabled={!input.trim()}
            aria-label="Solve"
            className="mb-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-full bg-sage text-white transition-all duration-150 hover:bg-sage-dk active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ArrowUp size={18} />
          </button>
        </div>
      </div>

      {showCamera && (
        <CameraCapture
          onClose={() => setShowCamera(false)}
          onConfirm={(text) => {
            setShowCamera(false);
            solve(text);
          }}
          onEdit={(text) => {
            setShowCamera(false);
            setInput(text);
            inputRef.current?.focus();
          }}
        />
      )}
    </div>
  );
}
