"use client";

import Link from "next/link";
import { useState } from "react";
import { MotionConfig, motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";

const TACTILE_EASE = [0.22, 1, 0.36, 1] as const;

const TYPE_IN_FEATURES = [
  {
    code: "01",
    title: "Live Carriage & Bell",
    detail:
      "Spring-driven printhead tracks your cursor with synthesized keystrokes, spacebar thud, and return bell.",
  },
  {
    code: "02",
    title: "Desk Lamp Spotlight",
    detail:
      "Toggle the Desk Lamp for a dark-room conic beam that illuminates lines directly above the carriage.",
  },
  {
    code: "03",
    title: "Typography & Paper",
    detail:
      "Typewriter, Normal, or Calligraphy across four paper tints, four inks, and fibrous paper grain.",
  },
  {
    code: "04",
    title: "Saved Box & 2x JPG",
    detail:
      "Persist pages in a tilted card stack and export or share crisp 2x JPG note cards offline.",
  },
];

const PREVIEW_PAPERS = [
  { id: "lavender", label: "Lavender", bg: "#E9D9EC", darkBg: "#2A232D" },
  { id: "cream", label: "Cream", bg: "#F1E8D2", darkBg: "#2D2822" },
  { id: "sage", label: "Sage", bg: "#D7E2D4", darkBg: "#222A25" },
  { id: "slate", label: "Slate", bg: "#CDD3DB", darkBg: "#23272F" },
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

  const paper = PREVIEW_PAPERS[paperIdx];
  const font = PREVIEW_FONTS[fontIdx];

  return (
    <MotionConfig reducedMotion="user">
      <section
        aria-label="New Launch: TYPE.IN"
        className="border-t border-brdr px-6 py-20 md:px-12 md:py-24"
      >
        <div className="mx-auto max-w-content">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.45, ease: TACTILE_EASE }}
            className="overflow-hidden rounded-2xl border border-brdr bg-cream"
          >
            <div className="grid items-center gap-10 p-6 md:p-10 lg:grid-cols-12">
              {/* Left editorial specification */}
              <div className="lg:col-span-7">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-charcoal px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-bg">
                    <span className="h-1.5 w-1.5 rounded-full bg-saffron" />
                    New Launch
                  </span>
                  <span className="whitespace-nowrap font-mono text-[11px] uppercase tracking-[0.14em] text-text-s">
                    01 · Writing Instrument
                  </span>
                </div>

                <h2 className="mt-5 text-3xl font-bold tracking-[-0.02em] text-charcoal md:text-4xl">
                  TYPE.IN — Tactile writing, stripped to essentials.
                </h2>

                <p className="mt-4 max-w-prose text-[15px] leading-relaxed text-text-s">
                  A mechanical typewriter studio inside VIDYA. Write on
                  textured paper with a live carriage rail, synthesized
                  keystrokes, Desk Lamp spotlight mode, and direct 2x JPG card
                  export.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <Link href="/type-in" className="btn-primary gap-1.5">
                    <span>Open TYPE.IN</span>
                    <ArrowUpRight size={15} />
                  </Link>
                  <Link href="/projects/type-in" className="btn-secondary">
                    Project Notes
                  </Link>
                </div>
              </div>

              {/* Right interactive specimen */}
              <div className="lg:col-span-5">
                <div
                  className="relative overflow-hidden rounded-xl border p-5 transition-colors duration-300"
                  style={{
                    backgroundColor: lampOn ? paper.darkBg : paper.bg,
                    borderColor: lampOn
                      ? "rgba(232, 220, 235, 0.16)"
                      : "rgba(31, 27, 36, 0.12)",
                    color: lampOn ? "#FFF6FF" : "#1F1B24",
                  }}
                >
                  {lampOn && (
                    <div
                      aria-hidden
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background:
                          "radial-gradient(circle at 62% 55%, rgba(255,245,230,0.22) 0%, rgba(13,11,15,0.48) 76%)",
                      }}
                    />
                  )}

                  <div className="relative flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.18em] opacity-75">
                    <span>TYPE.IN · SPECIMEN</span>
                    <button
                      type="button"
                      onClick={() => setLampOn((v) => !v)}
                      className="rounded-full border border-current/25 px-2.5 py-0.5 text-[10px] tracking-[0.12em] transition-colors hover:bg-current/10"
                    >
                      {lampOn ? "Lamp: On" : "Lamp: Off"}
                    </button>
                  </div>

                  <div className="relative mt-5 flex min-h-[78px] items-center">
                    <p
                      className={`text-[15px] leading-relaxed ${font.className}`}
                    >
                      &ldquo;Everything begins with knowledge — and a quiet page
                      to shape it.&rdquo;
                    </p>
                  </div>

                  {/* Mechanical rail & spring carriage */}
                  <div className="relative my-5 h-5 w-full">
                    <div className="absolute inset-x-0 top-2 h-1 rounded-full bg-[#1E1D21]/80" />
                    <motion.div
                      animate={{ x: [20, 152, 84] }}
                      transition={{
                        duration: 4.8,
                        repeat: Infinity,
                        repeatType: "mirror",
                        ease: TACTILE_EASE,
                      }}
                      className="absolute top-0.5 flex h-4 w-9 items-center gap-1 rounded-full border border-white/15 bg-[#232127] px-1.5"
                    >
                      <span className="h-1 w-1 rounded-full bg-[#4ADE80]" />
                      <span className="h-1 w-1 rounded-full bg-[#FBBF24]" />
                    </motion.div>
                  </div>

                  {/* Interactive paper & font controls */}
                  <div className="relative flex flex-wrap items-center justify-between gap-3 border-t border-current/15 pt-3.5">
                    <div className="flex items-center gap-2">
                      {PREVIEW_PAPERS.map((p, idx) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setPaperIdx(idx)}
                          aria-label={`Preview ${p.label} paper`}
                          className={`h-6 w-6 rounded-full border transition-transform ${
                            paperIdx === idx
                              ? "scale-105 border-current ring-2 ring-current/40 ring-offset-1 ring-offset-transparent"
                              : "border-current/40 opacity-85 hover:opacity-100"
                          }`}
                          style={{ backgroundColor: lampOn ? p.darkBg : p.bg }}
                        />
                      ))}
                    </div>
                    <div className="flex flex-wrap items-center gap-1">
                      {PREVIEW_FONTS.map((f, idx) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setFontIdx(idx)}
                          className={`min-h-[30px] rounded-full border px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.06em] transition-colors ${
                            fontIdx === idx
                              ? "border-current/35 bg-current/15 font-semibold"
                              : "border-transparent opacity-75 hover:opacity-100"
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

            {/* 4-cell hairline matrix */}
            <div className="grid gap-px border-t border-brdr bg-brdr sm:grid-cols-2 lg:grid-cols-4">
              {TYPE_IN_FEATURES.map((feat, idx) => (
                <motion.div
                  key={feat.code}
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{
                    duration: 0.4,
                    delay: idx * 0.07,
                    ease: TACTILE_EASE,
                  }}
                  className="bg-card p-5 transition-colors duration-150 hover:bg-bg"
                >
                  <span className="font-mono text-[10px] tracking-[0.14em] text-text-s">
                    {feat.code}
                  </span>
                  <h3 className="mt-2 text-[13px] font-semibold text-charcoal">
                    {feat.title}
                  </h3>
                  <p className="mt-1.5 text-[12px] leading-relaxed text-text-s">
                    {feat.detail}
                  </p>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>
    </MotionConfig>
  );
}
