"use client";

import Link from "next/link";
import { useState } from "react";
import { MotionConfig, motion } from "framer-motion";
import { Sparkles, Volume2, Lamp, Layers, ImageDown } from "lucide-react";

const TACTILE_EASE = [0.22, 1, 0.36, 1] as const;

const TYPE_IN_FEATURES = [
  {
    icon: Volume2,
    title: "Live Carriage & Bell",
    detail:
      "A spring-driven printhead tracks your cursor with synthesized keystrokes, spacebar thud, and return bell.",
  },
  {
    icon: Lamp,
    title: "Desk Lamp Spotlight",
    detail:
      "Flip the Desk Lamp for a dark-room conic beam that illuminates words right above the carriage.",
  },
  {
    icon: Layers,
    title: "Fonts, Papers & Stamps",
    detail:
      "Typewriter, Normal, or Calligraphy across 4 textured paper tints, 4 ink colors, and stamped icons.",
  },
  {
    icon: ImageDown,
    title: "Saved Box & 2x JPG Export",
    detail:
      "Auto-save pages in a tilted card stack and download or share high-resolution JPG note cards.",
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
  { id: "calligraphy", label: "Calligraphy", className: "font-calligraphy text-xl" },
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
      className="px-6 py-16 md:px-12 md:py-20"
    >
      <div className="mx-auto max-w-content">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.55, ease: TACTILE_EASE }}
          className="relative overflow-hidden rounded-2xl border border-brdr bg-cream p-6 shadow-[0_6px_28px_rgba(0,0,0,0.06)] md:p-10"
        >
          {/* Ambient pastel glow */}
          <div
            aria-hidden
            className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-hl-lavender opacity-60 blur-3xl"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-saffron/20 opacity-60 blur-3xl"
          />

          <div className="relative grid items-center gap-10 lg:grid-cols-12">
            {/* Copy & CTAs */}
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-saffron/35 bg-saffron/15 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-saffron">
                <Sparkles size={13} />
                <span>New Launch</span>
              </div>

              <h2 className="mt-4 text-3xl font-bold leading-tight text-charcoal md:text-4xl">
                TYPE.IN — A tactile typewriter for your words.
              </h2>

              <p className="mt-4 max-w-prose leading-relaxed text-text-s">
                Now live inside VIDYA. Write on textured paper with a live
                spring-driven carriage, synthesized keystrokes and bell, a Desk
                Lamp spotlight mode, and instant 2x JPG card export.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link href="/type-in" className="btn-primary">
                  Open TYPE.IN →
                </Link>
                <Link href="/projects/type-in" className="btn-secondary">
                  Read Project Vision
                </Link>
              </div>
            </div>

            {/* Interactive Miniature TYPE.IN Preview */}
            <div className="lg:col-span-5">
              <div
                className="relative overflow-hidden rounded-2xl border p-5 shadow-lg transition-colors duration-300"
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
                        "radial-gradient(circle at 62% 55%, rgba(255,245,230,0.22) 0%, rgba(13,11,15,0.45) 75%)",
                    }}
                  />
                )}

                <div className="relative flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.2em] opacity-75">
                  <span>TYPE.IN · STUDIO</span>
                  <button
                    type="button"
                    onClick={() => setLampOn((v) => !v)}
                    className="rounded-full border border-current/25 px-2.5 py-0.5 text-[10px] tracking-[0.12em] transition-colors hover:bg-current/10"
                  >
                    {lampOn ? "Lamp: On" : "Lamp: Off"}
                  </button>
                </div>

                <p className={`relative mt-5 min-h-[60px] text-base leading-relaxed ${font.className}`}>
                  &ldquo;Everything begins with knowledge — and a quiet page to
                  shape it.&rdquo;
                </p>

                {/* Miniature mechanical carriage rail */}
                <div className="relative my-5 h-5 w-full">
                  <div className="absolute inset-x-0 top-2 h-1.5 rounded-full bg-[#1E1D21]/80" />
                  <motion.div
                    animate={{ x: [24, 148, 86] }}
                    transition={{
                      duration: 4.5,
                      repeat: Infinity,
                      repeatType: "mirror",
                      ease: TACTILE_EASE,
                    }}
                    className="absolute top-0.5 flex h-4 w-10 items-center gap-1 rounded-full border border-white/15 bg-[#232127] px-1.5 shadow"
                  >
                    <span className="h-1 w-1 rounded-full bg-[#4ADE80]" />
                    <span className="h-1 w-1 rounded-full bg-[#FBBF24]" />
                  </motion.div>
                </div>

                {/* Interactive paper & font controls */}
                <div className="relative flex flex-wrap items-center justify-between gap-2 border-t border-current/10 pt-3">
                  <div className="flex items-center gap-1.5">
                    {PREVIEW_PAPERS.map((p, idx) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setPaperIdx(idx)}
                        aria-label={`Preview ${p.label} paper`}
                        className={`h-5 w-5 rounded-full border transition-transform ${
                          paperIdx === idx
                            ? "scale-110 border-current ring-2 ring-current/30"
                            : "border-current/30 opacity-75 hover:opacity-100"
                        }`}
                        style={{ backgroundColor: lampOn ? p.darkBg : p.bg }}
                      />
                    ))}
                  </div>
                  <div className="flex items-center gap-1">
                    {PREVIEW_FONTS.map((f, idx) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setFontIdx(idx)}
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] transition-colors ${
                          fontIdx === idx
                            ? "bg-current/15"
                            : "opacity-65 hover:opacity-100"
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

          {/* One-by-one TYPE.IN launch feature cards */}
          <div className="relative mt-9 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {TYPE_IN_FEATURES.map((feat, idx) => {
              const Icon = feat.icon;
              return (
                <motion.div
                  key={feat.title}
                  initial={{ opacity: 0, y: 20, scale: 0.96 }}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{
                    duration: 0.45,
                    delay: idx * 0.09,
                    ease: TACTILE_EASE,
                  }}
                  whileHover={{ y: -3 }}
                  className="rounded-xl border border-brdr bg-card p-4 transition-shadow duration-200 hover:shadow-[0_8px_20px_rgba(0,0,0,0.08)]"
                >
                  <div className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-hl-lavender text-charcoal">
                    <Icon size={16} />
                  </div>
                  <h3 className="mt-3 text-sm font-bold text-charcoal">
                    {feat.title}
                  </h3>
                  <p className="mt-1 text-[13px] leading-snug text-text-s">
                    {feat.detail}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </motion.div>
      </div>
    </section>
    </MotionConfig>
  );
}
