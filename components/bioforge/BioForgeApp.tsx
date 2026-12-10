"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ClipboardCopy, Download } from "lucide-react";
import {
  aminoAcidName,
  analyzeSequence,
  MAX_SEQUENCE_LENGTH,
  type ReadingFrame,
  type SeqMode,
  type SequenceAnalysis,
} from "@/lib/bioforge/sequences";
import { COPY } from "@/data/copy";
import { trackEvent } from "@/lib/observability/analytics";

const SAMPLE_FASTA = `>BRCA1_partial_exon Example DNA
ATGGATTTATCTGCTCTTCGCGTTGAAGAAGTACAAAATGTCATTAATGCTATGCAGAAAATCTTAGAGTGTCCCATCTAA`;

const MAX_DISPLAY_CHARS = 3000;

function downloadText(filename: string, content: string) {
  try {
    trackEvent("export", "/bio-forge", "bio-forge");
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  } catch {
    // ignore unsupported download environments
  }
}

function OutputRow({
  label,
  value,
  fileBase,
  fastaHeader,
}: {
  label: string;
  value: string;
  fileBase: string;
  fastaHeader?: string | null;
}) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard unavailable
    }
  }

  const display =
    value.length > MAX_DISPLAY_CHARS
      ? `${value.slice(0, MAX_DISPLAY_CHARS)}… (${value.length.toLocaleString("en-IN")} total chars — use Copy or Download for full sequence)`
      : value;

  return (
    <div className="rounded-xl border border-brdr bg-card px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-text-s">
          {label}
        </p>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={copy}
            aria-label={`Copy ${label}`}
            className="inline-flex h-8 items-center gap-1 rounded-full border border-brdr px-2.5 text-[11px] font-semibold text-charcoal transition-colors duration-150 hover:bg-surf2"
          >
            {copied ? <Check size={13} /> : <ClipboardCopy size={13} />}
            <span>{copied ? "Copied" : "Copy"}</span>
          </button>
          <button
            type="button"
            onClick={() => downloadText(`${fileBase}.txt`, value)}
            aria-label={`Download ${label} as text`}
            className="inline-flex h-8 items-center gap-1 rounded-full border border-brdr px-2.5 text-[11px] font-semibold text-charcoal transition-colors duration-150 hover:bg-surf2"
          >
            <Download size={13} />
            <span>.txt</span>
          </button>
          <button
            type="button"
            onClick={() =>
              downloadText(
                `${fileBase}.fasta`,
                `>${fastaHeader || label}\n${value}\n`,
              )
            }
            aria-label={`Download ${label} as FASTA`}
            className="inline-flex h-8 items-center gap-1 rounded-full border border-brdr px-2.5 text-[11px] font-semibold text-charcoal transition-colors duration-150 hover:bg-surf2"
          >
            <Download size={13} />
            <span>.fasta</span>
          </button>
        </div>
      </div>
      <p className="mt-2 break-all font-mono text-[13px] text-charcoal">{display}</p>
    </div>
  );
}

type AnalysisResult = SequenceAnalysis | { error: string; position?: number } | null;

export default function BioForgeApp() {
  const [raw, setRaw] = useState("");
  const [frame, setFrame] = useState<ReadingFrame>(1);
  const [mode, setMode] = useState<SeqMode>("auto");
  const [analysis, setAnalysis] = useState<AnalysisResult>(null);
  const [computing, setComputing] = useState(false);

  const [ask, setAsk] = useState("");
  const [answer, setAnswer] = useState<string | null>(null);
  const [askLoading, setAskLoading] = useState(false);
  const [askError, setAskError] = useState<string | null>(null);
  const [online, setOnline] = useState(true);

  const workerRef = useRef<Worker | null>(null);
  const jobIdRef = useRef(0);

  useEffect(() => {
    setOnline(typeof navigator === "undefined" ? true : navigator.onLine);
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  // Create/clean up Web Worker for non-blocking sequence computation.
  useEffect(() => {
    if (typeof Worker === "undefined") return;
    try {
      const w = new Worker(new URL("@/lib/bioforge/worker.ts", import.meta.url));
      w.onmessage = (
        ev: MessageEvent<{ id: number; result: AnalysisResult }>,
      ) => {
        if (ev.data.id === jobIdRef.current) {
          setAnalysis(ev.data.result);
          setComputing(false);
        }
      };
      w.onerror = () => {
        w.terminate();
        workerRef.current = null;
        setComputing(false);
      };
      workerRef.current = w;
      return () => {
        w.terminate();
        workerRef.current = null;
      };
    } catch {
      workerRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!raw.trim()) {
      setAnalysis(null);
      setComputing(false);
      return;
    }
    const id = ++jobIdRef.current;
    if (workerRef.current) {
      setComputing(true);
      workerRef.current.postMessage({ id, raw, options: { frame, mode } });
    } else {
      setAnalysis(analyzeSequence(raw, { frame, mode }));
    }
  }, [raw, frame, mode]);

  async function submitQuestion() {
    const q = ask.trim();
    if (q.length < 3 || askLoading || !online) return;
    setAskLoading(true);
    setAskError(null);
    setAnswer(null);
    try {
      const res = await fetch("/api/ask-bioforge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q }),
      });
      const data = (await res.json().catch(() => null)) as
        | { answer?: string; error?: string }
        | null;
      if (res.ok && typeof data?.answer === "string") {
        setAnswer(data.answer);
      } else {
        trackEvent("error_shown", "/bio-forge", "bio-forge");
        setAskError(
          data?.error ?? "Bio Forge is unavailable right now. Please try again.",
        );
      }
    } catch {
      trackEvent("error_shown", "/bio-forge", "bio-forge");
      setAskError("Bio Forge is unavailable right now. Please try again.");
    } finally {
      setAskLoading(false);
    }
  }

  const a = analysis && !("error" in analysis) ? analysis : null;
  const err = analysis && "error" in analysis ? analysis.error : null;

  return (
    <section className="px-6 pb-16 pt-20 md:px-12 md:py-20">
      <div className="mx-auto max-w-2xl">
        <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-text-s">
          Bioinformatics · Offline Analysis
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-charcoal md:text-4xl">
          BIO FORGE
        </h1>
        <div aria-hidden className="mt-3 h-px w-16 bg-saffron" />

        {/* Sequence input */}
        <form onSubmit={(e) => e.preventDefault()} className="mt-8 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="bioforge-seq"
              className="text-xs font-semibold uppercase tracking-[0.12em] text-text-s"
            >
              Sequence (FASTA or raw DNA, RNA, protein)
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setRaw(SAMPLE_FASTA)}
                className="rounded-full border border-brdr bg-card px-3 py-1 text-xs font-semibold text-charcoal transition-colors hover:bg-surf2"
              >
                Load sample
              </button>
              {raw && (
                <button
                  type="button"
                  onClick={() => setRaw("")}
                  className="rounded-full border border-brdr bg-card px-3 py-1 text-xs font-semibold text-text-s transition-colors hover:bg-surf2 hover:text-charcoal"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          <textarea
            id="bioforge-seq"
            value={raw}
            onChange={(e) => setRaw(e.target.value)}
            rows={4}
            maxLength={MAX_SEQUENCE_LENGTH + 20_000}
            placeholder="e.g. >Sample DNA&#10;ATGGCCTATTAA"
            aria-describedby="bioforge-seq-hint"
            className="w-full resize-y rounded-2xl border border-brdr bg-card px-4 py-3 font-mono text-[14px] tracking-wide text-charcoal outline-none transition-colors duration-150 placeholder:text-text-s focus:border-sage"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p id="bioforge-seq-hint" className="text-xs text-text-s">
              Accepts FASTA headers and raw text (strips spaces and digits). Limit:{" "}
              {MAX_SEQUENCE_LENGTH.toLocaleString("en-IN")} letters. Runs in a local Web Worker.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="bioforge-mode" className="text-xs font-medium text-text-s">
                Alphabet
              </label>
              <select
                id="bioforge-mode"
                value={mode}
                onChange={(e) => setMode(e.target.value as SeqMode)}
                className="h-9 rounded-lg border border-brdr bg-card px-2.5 text-xs font-semibold text-charcoal focus:border-sage focus:outline-none"
              >
                <option value="auto">Auto-detect</option>
                <option value="DNA">DNA (ACGTN)</option>
                <option value="RNA">RNA (ACGUN)</option>
                <option value="Protein">Protein (20 AA)</option>
              </select>

              <label htmlFor="bioforge-frame" className="text-xs font-medium text-text-s">
                Frame
              </label>
              <select
                id="bioforge-frame"
                value={frame}
                onChange={(e) => setFrame(Number(e.target.value) as ReadingFrame)}
                className="h-9 rounded-lg border border-brdr bg-card px-2.5 text-xs font-semibold text-charcoal focus:border-sage focus:outline-none"
              >
                <option value={1}>Frame 1 (+0)</option>
                <option value={2}>Frame 2 (+1)</option>
                <option value={3}>Frame 3 (+2)</option>
              </select>
            </div>
          </div>
        </form>

        {computing && (
          <p role="status" className="mt-4 font-mono text-xs text-text-s">
            Processing sequence in worker…
          </p>
        )}

        {err && (
          <div
            role="alert"
            className="step-in mt-4 rounded-2xl border border-brdr bg-[var(--err-bg)] p-4"
          >
            <p className="text-[14px] text-[var(--err-text)]">{err}</p>
          </div>
        )}

        {a && (
          <section aria-live="polite" className="step-in mt-6">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-cream px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-charcoal">
                {a.type}
              </span>
              <span className="text-[13px] text-text-s">
                {a.length.toLocaleString("en-IN")} letters
              </span>
              {a.header && (
                <span className="rounded-full border border-brdr bg-card px-2.5 py-0.5 font-mono text-[11px] text-text-s">
                  {a.header}
                </span>
              )}
            </div>

            {/* Stats & base percentages */}
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {Object.entries(a.counts).map(([letter, n]) => (
                <div
                  key={letter}
                  className="rounded-xl border border-brdr bg-card px-3 py-2 text-center"
                >
                  <p className="font-mono text-lg font-bold text-charcoal">{letter}</p>
                  <p className="text-[12px] text-text-s">
                    {n.toLocaleString("en-IN")} ({a.percentages[letter] ?? 0}%)
                  </p>
                </div>
              ))}
              {a.gcPercent !== null && (
                <div className="rounded-xl border border-brdr bg-card px-3 py-2 text-center">
                  <p className="font-mono text-lg font-bold text-charcoal">
                    {a.gcPercent}%
                  </p>
                  <p className="text-[12px] text-text-s">GC content</p>
                </div>
              )}
            </div>

            {/* Transformations */}
            <div className="mt-4 space-y-2.5">
              {a.reverseComplement !== null && (
                <OutputRow
                  label="Reverse complement (DNA)"
                  value={a.reverseComplement}
                  fileBase="reverse-complement"
                  fastaHeader={a.header}
                />
              )}
              {a.transcribed !== null && (
                <OutputRow
                  label="Transcription (mRNA)"
                  value={a.transcribed}
                  fileBase="transcribed-mrna"
                  fastaHeader={a.header}
                />
              )}
              {a.translated !== null && (
                <OutputRow
                  label={`Translation (protein, frame ${a.frame})`}
                  value={a.translated || "(too short for 1 codon in this frame)"}
                  fileBase={`protein-frame-${a.frame}`}
                  fastaHeader={a.header}
                />
              )}
            </div>

            {/* Translation details */}
            {a.translated !== null && (
              <div className="mt-3 space-y-1 text-[13px] leading-relaxed text-text-s">
                {a.translated && a.translated.length <= 120 && (
                  <p>
                    {a.translated === "*"
                      ? `Frame ${a.frame} starts with a stop codon.`
                      : [...a.translated]
                          .map((letter, i) => `${i + 1}. ${aminoAcidName(letter)}`)
                          .join(" · ")}
                  </p>
                )}
                <p>
                  Stop codons: {a.stopCodons} · Trailing incomplete bases ignored:{" "}
                  {a.incompleteBases}.
                </p>
              </div>
            )}
          </section>
        )}

        {/* Ask Bio Forge */}
        <div className="mt-14 rounded-xl border border-brdr bg-card p-5 md:p-6">
          <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-charcoal">
            Ask Bio Forge
          </h2>
          <p className="mt-2 text-[13px] font-medium leading-relaxed text-text-s">
            {COPY.bioforge.disclaimer}
          </p>

          {!online && (
            <p
              role="status"
              className="mt-3 rounded-xl border border-saffron bg-hl-sand px-3 py-2 text-xs text-charcoal"
            >
              You are offline. Live biology Q&amp;A is unavailable, but all sequence tools above run locally in your browser.
            </p>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitQuestion();
            }}
            className="mt-4 flex gap-2"
          >
            <input
              value={ask}
              onChange={(e) => setAsk(e.target.value)}
              maxLength={300}
              disabled={!online}
              placeholder={online ? "Ask a biology question…" : "Unavailable offline"}
              aria-label="Ask Bio Forge"
              className="h-11 min-w-0 flex-1 rounded-full border border-brdr bg-card px-4 text-[15px] text-charcoal outline-none transition-colors duration-150 placeholder:text-text-s focus:border-sage disabled:cursor-not-allowed disabled:opacity-60 md:h-10"
            />
            <button
              type="submit"
              disabled={!online || askLoading || ask.trim().length < 3}
              className="btn-primary shrink-0 disabled:opacity-50"
            >
              {askLoading ? "Thinking…" : "Ask"}
            </button>
          </form>
          {askError && (
            <div className="step-in mt-4 rounded-xl border border-brdr bg-[var(--err-bg)] p-4">
              <p className="text-[14px] text-[var(--err-text)]">{askError}</p>
            </div>
          )}
          {answer && (
            <div
              aria-live="polite"
              className="step-in mt-4 rounded-xl border border-brdr bg-card p-4"
            >
              <p className="whitespace-pre-wrap text-[14px] leading-relaxed text-charcoal">
                {answer}
              </p>
            </div>
          )}
        </div>

        <p className="mt-12 border-t border-brdr pt-6 text-[13px] text-text-s">
          A project by VIDYA. Sequence tools run in your browser inside a local Web Worker — no sequence data leaves your device.
        </p>
      </div>
    </section>
  );
}
