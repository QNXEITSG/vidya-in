"use client";

import dynamic from "next/dynamic";
import { createElement, useEffect, useMemo, useRef, useState } from "react";
import { ArrowUp, Camera, Check, ClipboardCopy, History, RotateCcw, Trash2 } from "lucide-react";
import type { MathOutcome } from "@/lib/calculator/engine";
import { validateMathSyntax } from "@/lib/calculator/syntax";
import StatusBadge from "@/components/StatusBadge";
import { readVersionedStorage, safeJsonParse, safeLocalGet, safeLocalRemove, writeVersionedStorage } from "@/lib/storage";
import { trackEvent } from "@/lib/observability/analytics";

const CameraCapture = dynamic(() => import("@/components/calculator/CameraCapture"), {
  ssr: false,
});

type Entry = { problem: string; outcome: MathOutcome };
type HistoryItem = { problem: string; answer: string; kind: string; at: number };

const HISTORY_KEY_V2 = "vidya-calculator-history-v2";
const LEGACY_KEY_V1 = "vidya-calculator-last";
const MAX_HISTORY = 20;

const EXAMPLE_PROBLEMS = [
  "(128 * 45) / 12 + 37",
  "2x + 7 = 19",
  "d/dx (x^3 + 4x)",
  "sqrt(144) + 3^4",
];

/**
 * CALCULATOR — deterministic on-device symbolic & numeric math reasoning.
 * Loads mathjs / nerdamer / OCR lazily so initial page load stays fast.
 */
export default function CalculatorApp() {
  const [input, setInput] = useState("");
  const [entries, setEntries] = useState<Entry[]>([]);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [loading, setLoading] = useState(false);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const [showCamera, setShowCamera] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const saved = readVersionedStorage<HistoryItem[]>({
      key: HISTORY_KEY_V2,
      currentVersion: 2,
      fallback: [],
      legacyKeys: [
        () => {
          const v1 = safeJsonParse<{ problem?: string; answer?: string; at?: number }>(
            safeLocalGet(LEGACY_KEY_V1),
          );
          if (v1?.problem && v1?.answer) {
            return [{ problem: v1.problem, answer: v1.answer, kind: "Saved", at: v1.at || Date.now() }];
          }
          return null;
        },
      ],
    });
    setHistory(saved.slice(0, MAX_HISTORY));
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [entries, loading]);

  const syntaxIssue = useMemo(() => validateMathSyntax(input), [input]);

  function pushHistory(problem: string, outcome: MathOutcome) {
    if (!outcome.ok) return;
    setHistory((prev) => {
      const next = [
        { problem, answer: outcome.answer, kind: outcome.kind, at: Date.now() },
        ...prev.filter((h) => h.problem !== problem),
      ].slice(0, MAX_HISTORY);
      writeVersionedStorage(HISTORY_KEY_V2, 2, next);
      return next;
    });
  }

  function clearHistory() {
    setHistory([]);
    safeLocalRemove(HISTORY_KEY_V2);
    safeLocalRemove(LEGACY_KEY_V1);
  }

  async function solve(text: string) {
    const q = text.trim();
    if (!q || loading) return;
    setLoading(true);
    try {
      const { solveMath } = await import("@/lib/calculator/engine");
      const outcome = solveMath(q);
      setEntries((prev) => [...prev, { problem: q, outcome }]);
      pushHistory(q, outcome);
      if (outcome.ok) {
        setInput("");
        if (inputRef.current) inputRef.current.style.height = "auto";
      } else {
        trackEvent("error_shown", "/calculator", "calculator");
      }
    } finally {
      setLoading(false);
    }
  }

  async function copyEntry(e: Entry, idx: number) {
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
      setCopiedIdx(idx);
      window.setTimeout(() => setCopiedIdx(null), 1800);
    } catch {
      // clipboard unavailable
    }
  }

  return (
    <div
      data-theme="dark"
      className="h-safe-screen flex flex-col bg-bg text-charcoal"
    >
      {/* Header */}
      <header className="flex flex-wrap items-center gap-2 border-b border-brdr py-3 pl-16 pr-4 md:pl-20 md:pr-5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-mono text-base font-bold tracking-[0.18em] text-charcoal">
              CALCULATOR
            </h1>
            <StatusBadge kind="local" />
          </div>
          <div className="font-mono text-[11px] text-text-s">
            Symbolic &amp; Numeric Math Reasoning
          </div>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowHistory((v) => !v)}
            aria-expanded={showHistory}
            aria-label="Toggle calculation history"
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-brdr bg-surf2 px-3 font-mono text-xs text-charcoal hover:border-sage"
          >
            <History size={13} />
            <span>History ({history.length})</span>
          </button>
          <div className="hidden items-center gap-2 rounded-full border border-brdr bg-surf2 px-3 py-1 font-mono text-[10px] text-text-s sm:inline-flex">
            <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-sage" />
            <span>{loading ? "Solving…" : "Ready"}</span>
          </div>
        </div>
      </header>

      {/* Collapsible history */}
      {showHistory && (
        <section
          aria-label="Calculation history"
          className="border-b border-brdr bg-surf2 px-4 py-3 md:px-8"
        >
          <div className="mx-auto max-w-3xl">
            <div className="mb-2 flex items-center justify-between">
              <p className="font-mono text-xs uppercase tracking-[0.12em] text-text-s">
                Recent calculations (last {MAX_HISTORY})
              </p>
              {history.length > 0 && (
                <button
                  type="button"
                  onClick={clearHistory}
                  className="inline-flex items-center gap-1 rounded-full border border-brdr px-2.5 py-1 text-xs text-text-s hover:bg-bg hover:text-charcoal"
                >
                  <Trash2 size={12} /> Clear history
                </button>
              )}
            </div>
            {history.length === 0 ? (
              <p className="text-xs text-text-s">No solved expressions saved yet.</p>
            ) : (
              <ul className="grid max-h-48 gap-1.5 overflow-y-auto sm:grid-cols-2">
                {history.map((item) => (
                  <li
                    key={`${item.problem}-${item.at}`}
                    className="flex items-center justify-between gap-2 rounded-xl border border-brdr bg-bg px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-mono text-charcoal">{item.problem}</p>
                      <p className="truncate font-mono text-[11px] text-sage">= {item.answer}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setShowHistory(false);
                        void solve(item.problem);
                      }}
                      aria-label={`Re-run ${item.problem}`}
                      className="inline-flex shrink-0 items-center gap-1 rounded-full border border-brdr px-2.5 py-1 text-[11px] text-charcoal hover:bg-surf2"
                    >
                      <RotateCcw size={11} /> Re-run
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}

      {/* Solved problems */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-6 md:px-8">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
          {entries.length === 0 && (
            <>
              <div className="msg-in max-w-[85%] rounded-2xl border border-brdr bg-surf2 px-4 py-3 text-[15px] leading-relaxed text-charcoal">
                Enter an expression, algebraic equation, derivative, or integral — or scan a printed problem cleanly on your device.
              </div>
              <div className="mt-1 flex flex-wrap gap-2">
                {EXAMPLE_PROBLEMS.map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => void solve(sample)}
                    className="min-h-[44px] rounded-full border border-brdr bg-surf2 px-3.5 py-2 font-mono text-xs text-charcoal transition-colors duration-150 hover:border-sage hover:bg-bg"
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
                      type="button"
                      onClick={() => void copyEntry(e, i)}
                      aria-label="Copy solution"
                      className="inline-flex h-9 items-center gap-1 rounded-full border border-brdr px-3 text-xs text-charcoal transition-colors hover:bg-bg"
                    >
                      {copiedIdx === i ? <Check size={13} /> : <ClipboardCopy size={13} />}
                      <span>{copiedIdx === i ? "Copied" : "Copy"}</span>
                    </button>
                  </div>
                  <p className="mt-2 break-words font-mono text-xl font-bold text-charcoal">
                    {createElement(
                      "math",
                      { "aria-label": `Result: ${e.outcome.answer}` },
                      createElement("mtext", null, e.outcome.answer),
                    )}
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
                <div
                  role="alert"
                  className="msg-in max-w-[92%] rounded-2xl border border-[#5A3333] bg-[#33221F] px-4 py-3 text-[15px] text-[#E8A9A9]"
                >
                  {e.outcome.error}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Composer */}
      <div className="border-t border-brdr px-4 py-3 pb-[calc(12px+env(safe-area-inset-bottom))] md:px-8">
        {syntaxIssue && (
          <p
            id="calc-syntax-hint"
            role="status"
            className="mx-auto mb-2 max-w-3xl px-2 font-mono text-xs text-[#E8A9A9]"
          >
            {syntaxIssue.message}
          </p>
        )}
        <div className="mx-auto flex w-full max-w-3xl items-end gap-2 rounded-3xl border border-brdr bg-surf2 px-3 py-2 transition-all duration-150 focus-within:border-sage focus-within:shadow-[0_0_0_3px_rgba(139,158,125,0.25)]">
          <button
            type="button"
            onClick={() => setShowCamera(true)}
            aria-label="Scan math problem from camera or image"
            className="mb-0.5 grid h-11 w-11 shrink-0 place-items-center rounded-full text-text-s transition-colors duration-150 hover:bg-bg hover:text-charcoal"
          >
            <Camera size={19} />
          </button>
          <textarea
            ref={inputRef}
            rows={1}
            value={input}
            onFocus={() => {
              void import("@/lib/calculator/engine");
            }}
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
                void solve(input);
              }
            }}
            placeholder="Solve math or scan a photo…"
            aria-label="Math problem"
            aria-describedby={syntaxIssue ? "calc-syntax-hint" : undefined}
            maxLength={300}
            className="max-h-[120px] min-w-0 flex-1 resize-none overflow-hidden bg-transparent py-2 text-[15px] leading-relaxed text-charcoal outline-none placeholder:text-text-s"
          />
          <button
            type="button"
            onClick={() => void solve(input)}
            disabled={!input.trim() || loading}
            aria-label="Solve"
            className="mb-0.5 grid h-11 w-11 shrink-0 place-items-center rounded-full bg-sage text-white transition-all duration-150 hover:bg-sage-dk active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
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
            void solve(text);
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
