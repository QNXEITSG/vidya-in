"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, Pause, Play } from "lucide-react";
import StatusBadge from "@/components/StatusBadge";

const PREVIEW_PAPERS = [
  { id: "lavender", label: "Lavender", bg: "#E9D9EC", darkBg: "#251E28" },
  { id: "cream", label: "Cream", bg: "#F1E8D2", darkBg: "#27221C" },
  { id: "sage", label: "Sage", bg: "#D7E2D4", darkBg: "#1D2620" },
  { id: "slate", label: "Slate", bg: "#CDD3DB", darkBg: "#1E222A" },
] as const;

const PREVIEW_FONTS = [
  { id: "typewriter", label: "Typewriter", className: "font-typewriter" },
  { id: "normal", label: "Normal", className: "font-sans" },
  {
    id: "calligraphy",
    label: "Calligraphy",
    className: "font-calligraphy text-xl",
  },
] as const;

export default function TypeInLaunchBanner() {
  const [paperIdx, setPaperIdx] = useState(0);
  const [fontIdx, setFontIdx] = useState(0);
  const [lampOn, setLampOn] = useState(false);
  const [motionPaused, setMotionPaused] = useState(false);

  const paper = PREVIEW_PAPERS[paperIdx];
  const font = PREVIEW_FONTS[fontIdx];

  return (
    <section
      aria-label="New Launch: TYPE.IN"
      className="border-t border-brdr px-6 py-14 md:px-12 md:py-16"
    >
      <div className="mx-auto max-w-content">
        <div className="overflow-hidden rounded-xl border border-brdr bg-cream">
          <div className="grid items-center gap-8 p-6 md:p-8 lg:grid-cols-12">
            {/* Left specification */}
            <div className="lg:col-span-6">
              <div className="flex flex-wrap items-center gap-2.5">
                <StatusBadge kind="new" />
                <span className="font-mono text-xs uppercase tracking-[0.14em] text-text-s">
                  Writing Studio
                </span>
              </div>

              <h2 className="fluid-h2 mt-4 font-bold text-charcoal">
                TYPE.IN — Tactile writing, stripped to essentials.
              </h2>

              <p className="mt-3 max-w-prose text-base leading-relaxed text-text-s">
                A mechanical typewriter studio inside VIDYA. Write on textured
                paper with live carriage motion, synthesized keystrokes, Desk
                Lamp mode, and 2x JPG card export.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link href="/type-in" prefetch={false} className="btn-primary gap-1.5">
                  <span>Open TYPE.IN</span>
                  <ArrowUpRight size={15} aria-hidden />
                </Link>
                <Link href="/projects/type-in" prefetch={false} className="btn-secondary">
                  Project Notes
                </Link>
              </div>
            </div>

            {/* Right interactive specimen */}
            <div className="lg:col-span-6">
              <div
                className="relative overflow-hidden rounded-xl border p-5 transition-colors duration-slow"
                style={{
                  backgroundColor: lampOn ? paper.darkBg : paper.bg,
                  borderColor: lampOn
                    ? "rgba(232, 220, 235, 0.24)"
                    : "rgba(31, 27, 36, 0.16)",
                  color: lampOn ? "#FBF7FE" : "#1C1C18",
                }}
              >
                {lampOn && (
                  <div
                    aria-hidden
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        "radial-gradient(circle at 60% 50%, rgba(255,245,230,0.16) 0%, rgba(13,11,15,0.42) 80%)",
                    }}
                  />
                )}

                <div className="relative flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-[0.14em]">
                  <span>TYPE.IN · SPECIMEN</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-label={
                        motionPaused
                          ? "Resume carriage animation"
                          : "Pause carriage animation"
                      }
                      aria-pressed={motionPaused}
                      onClick={() => setMotionPaused((v) => !v)}
                      className="inline-flex min-h-[32px] items-center gap-1 rounded-full border border-current/30 px-2.5 py-0.5 text-[10px] tracking-[0.1em] transition-colors hover:bg-current/10"
                    >
                      {motionPaused ? (
                        <>
                          <Play size={10} aria-hidden />
                          <span>Resume</span>
                        </>
                      ) : (
                        <>
                          <Pause size={10} aria-hidden />
                          <span>Pause</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      aria-label="Toggle specimen desk lamp"
                      aria-pressed={lampOn}
                      onClick={() => setLampOn((v) => !v)}
                      className="min-h-[32px] rounded-full border border-current/30 px-3 py-0.5 text-[10px] font-semibold tracking-[0.12em] transition-colors hover:bg-current/10"
                    >
                      {lampOn ? "Lamp: On" : "Lamp: Off"}
                    </button>
                  </div>
                </div>

                <div className="relative mt-5 flex min-h-[72px] items-center">
                  <p className={`text-base leading-relaxed ${font.className}`}>
                    &ldquo;Everything begins with knowledge — and a quiet page to
                    shape it.&rdquo;
                  </p>
                </div>

                {/* Mechanical rail & spring carriage (CSS animation with pause support) */}
                <div className="relative my-5 h-5 w-full overflow-hidden">
                  <div className="absolute inset-x-0 top-2 h-1 rounded-full bg-[#1E1D21]/80" />
                  <div
                    aria-hidden
                    className={`absolute top-0.5 flex h-4 w-9 items-center gap-1 rounded-full border border-white/25 bg-[#232127] px-1.5 motion-reduce:animate-none ${
                      motionPaused ? "" : "animate-pulse"
                    }`}
                    style={{ left: motionPaused ? "46%" : "34%" }}
                  >
                    <span className="h-1 w-1 rounded-full bg-[#4ADE80]" />
                    <span className="h-1 w-1 rounded-full bg-[#FBBF24]" />
                  </div>
                </div>

                {/* Interactive paper & font controls */}
                <div className="relative flex flex-wrap items-center justify-between gap-3 border-t border-current/20 pt-3.5">
                  <div role="radiogroup" aria-label="Specimen paper tint" className="flex items-center gap-2">
                    {PREVIEW_PAPERS.map((p, idx) => (
                      <button
                        key={p.id}
                        type="button"
                        role="radio"
                        aria-checked={paperIdx === idx}
                        aria-label={`${p.label} paper`}
                        onClick={() => setPaperIdx(idx)}
                        className={`h-7 w-7 rounded-full border transition-transform ${
                          paperIdx === idx
                            ? "scale-105 border-current ring-2 ring-current/50 ring-offset-1 ring-offset-transparent"
                            : "border-current/45 opacity-90 hover:opacity-100"
                        }`}
                        style={{ backgroundColor: lampOn ? p.darkBg : p.bg }}
                      />
                    ))}
                  </div>
                  <div role="radiogroup" aria-label="Specimen font style" className="flex flex-wrap items-center gap-1.5">
                    {PREVIEW_FONTS.map((f, idx) => (
                      <button
                        key={f.id}
                        type="button"
                        role="radio"
                        aria-checked={fontIdx === idx}
                        onClick={() => setFontIdx(idx)}
                        className={`min-h-[34px] rounded-full border px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.06em] transition-colors ${
                          fontIdx === idx
                            ? "border-current/50 bg-current/15 font-semibold"
                            : "border-current/20 hover:bg-current/10"
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
