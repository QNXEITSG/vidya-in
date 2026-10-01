"use client";

import { useMemo, useState } from "react";
import { Check, ClipboardCopy } from "lucide-react";
import { aminoAcidName, analyzeSequence, type SequenceAnalysis } from "@/lib/bioforge/sequences";

function CopyRow({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard unavailable
    }
  }
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-brdr bg-card px-4 py-3">
      <div className="min-w-0">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-text-s">{label}</p>
        <p className="mt-0.5 break-all font-mono text-[14px] text-charcoal">{value}</p>
      </div>
      <button
        onClick={copy}
        aria-label={`Copy ${label}`}
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-brdr text-charcoal transition-colors duration-150 hover:bg-surf2"
      >
        {copied ? <Check size={15} /> : <ClipboardCopy size={15} />}
      </button>
    </div>
  );
}

export default function BioForgeApp() {
  const [raw, setRaw] = useState("");
  const [ask, setAsk] = useState("");
  const [answer, setAnswer] = useState<string | null>(null);
  const [askLoading, setAskLoading] = useState(false);
  const [askError, setAskError] = useState<string | null>(null);

  const analysis: SequenceAnalysis | { error: string } | null = useMemo(
    () => (raw.trim() ? analyzeSequence(raw) : null),
    [raw],
  );

  async function submitQuestion() {
    const q = ask.trim();
    if (q.length < 3 || askLoading) return;
    setAskLoading(true);
    setAskError(null);
    setAnswer(null);
    try {
      const res = await fetch("/api/ask-bioforge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q }),
      });
      const data = (await res.json().catch(() => null)) as { answer?: string; error?: string } | null;
      if (res.ok && typeof data?.answer === "string") {
        setAnswer(data.answer);
      } else {
        setAskError(data?.error ?? "Bio Forge is unavailable right now. Please try again.");
      }
    } catch {
      setAskError("Bio Forge is unavailable right now. Please try again.");
    } finally {
      setAskLoading(false);
    }
  }

  const a = analysis && !("error" in analysis) ? analysis : null;
  const err = analysis && "error" in analysis ? analysis.error : null;

  return (
    <section className="px-6 py-16 md:px-12 md:py-20">
      <div className="mx-auto max-w-2xl">
        <h1 className="text-3xl font-bold tracking-[0.08em] text-charcoal md:text-4xl">
          BIO FORGE
        </h1>
        <div aria-hidden className="mt-3 h-[3px] w-16 bg-saffron" />
        <p className="mt-5 text-base leading-relaxed text-text-s md:text-lg">
          Paste a DNA, RNA or protein sequence and get its stats instantly —
          base counts, GC content, reverse complement, transcription and
          translation. Everything runs locally in your browser.
        </p>

        {/* Sequence input */}
        <form
          onSubmit={(e) => e.preventDefault()}
          className="mt-8"
        >
          <label htmlFor="bioforge-seq" className="text-xs font-semibold uppercase tracking-[0.12em] text-text-s">
            Sequence (DNA, RNA or protein)
          </label>
          <textarea
            id="bioforge-seq"
            value={raw}
            onChange={(e) => setRaw(e.target.value)}
            rows={3}
            maxLength={5000}
            placeholder="e.g. ATGGCCTATTAA"
            className="mt-1 w-full resize-none rounded-2xl border border-brdr bg-card px-4 py-3 font-mono text-[15px] tracking-wide text-charcoal outline-none transition-colors duration-150 placeholder:text-text-s focus:border-sage"
          />
        </form>

        {err && (
          <div className="step-in mt-4 rounded-2xl border border-brdr bg-[var(--err-bg)] p-4">
            <p className="text-[14px] text-[var(--err-text)]">{err}</p>
          </div>
        )}

        {a && (
          <section aria-live="polite" className="step-in mt-6">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-cream px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-text-s">
                {a.type}
              </span>
              <span className="text-[13px] text-text-s">{a.length} letters</span>
            </div>

            {/* Stats */}
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {Object.entries(a.counts).map(([letter, n]) => (
                <div key={letter} className="rounded-xl border border-brdr bg-card px-3 py-2 text-center">
                  <p className="font-mono text-lg font-bold text-charcoal">{letter}</p>
                  <p className="text-[12px] text-text-s">{n}</p>
                </div>
              ))}
              {a.gcPercent !== null && (
                <div className="rounded-xl border border-brdr bg-card px-3 py-2 text-center">
                  <p className="font-mono text-lg font-bold text-charcoal">{a.gcPercent}%</p>
                  <p className="text-[12px] text-text-s">GC content</p>
                </div>
              )}
            </div>

            {/* Transformations */}
            <div className="mt-4 space-y-2">
              {a.reverseComplement !== null && (
                <CopyRow label="Reverse complement (DNA)" value={a.reverseComplement} />
              )}
              {a.transcribed !== null && <CopyRow label="Transcription (mRNA)" value={a.transcribed} />}
              {a.translated !== null && <CopyRow label="Translation (protein, frame 1)" value={a.translated} />}
            </div>

            {/* Translation legend */}
            {a.translated && (
              <p className="mt-3 text-[13px] leading-relaxed text-text-s">
                {a.translated === "*"
                  ? "The sequence starts with a stop codon — no protein is produced from frame 1."
                  : [...a.translated].map((letter, i) => `${i + 1}. ${aminoAcidName(letter)}`).join(" · ")}
                {a.translated.includes("*") && !a.translated.startsWith("*") ? " · * = stop codon" : ""}
              </p>
            )}
          </section>
        )}

        {/* Ask Bio Forge */}
        <div className="mt-14 rounded-2xl border border-brdr bg-cream p-5 md:p-6">
          <h2 className="text-sm font-bold uppercase tracking-[0.12em] text-charcoal">
            Ask Bio Forge
          </h2>
          <p className="mt-2 text-[13px] leading-relaxed text-text-s">
            Biology questions, explained simply — for learning only, never
            medical advice.
          </p>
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
              placeholder="e.g. What does the ribosome do?"
              aria-label="Ask Bio Forge"
              className="h-11 min-w-0 flex-1 rounded-full border border-brdr bg-card px-4 text-[15px] text-charcoal outline-none transition-colors duration-150 placeholder:text-text-s focus:border-sage md:h-10"
            />
            <button
              type="submit"
              disabled={askLoading || ask.trim().length < 3}
              className="btn-primary shrink-0"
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
            <div aria-live="polite" className="step-in mt-4 rounded-xl border border-brdr bg-card p-4">
              <p className="whitespace-pre-wrap text-[14px] leading-relaxed text-charcoal">{answer}</p>
            </div>
          )}
          <p className="mt-4 text-[12px] leading-relaxed text-text-s">
            For learning only — not medical, diagnostic or treatment advice.
          </p>
        </div>

        <p className="mt-12 border-t border-brdr pt-6 text-[13px] text-text-s">
          A project by VIDYA. Sequence tools run entirely in your browser — no
          data leaves your device.
        </p>
      </div>
    </section>
  );
}
