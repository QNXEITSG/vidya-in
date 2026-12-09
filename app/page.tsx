import type { Metadata } from "next";
import Link from "next/link";
import Footer from "@/components/Footer";
import BrainModule from "@/components/BrainModule";
import GiniPreview from "@/components/GiniPreview";
import Reveal from "@/components/Reveal";
import TypeInLaunchBanner from "@/components/TypeInLaunchBanner";
import AppsFeatureShowcase from "@/components/AppsFeatureShowcase";
import { CAPABILITIES } from "@/lib/capabilities";
import { buildPageMetadata } from "@/lib/metadata";

export const metadata: Metadata = buildPageMetadata({
  title: "VIDYA — Independent Software & Local AI",
  description:
    "Built in India. An independent software suite spanning GINI local AI, TYPE.IN writing studio, Sangeet music rooms, biology, planning, math & space.",
  path: "/",
  ogImage: "/og/home.png",
  ogAlt: "VIDYA — Everything begins with knowledge, architectural preview card",
});

const HERO_INDEX = [
  { code: "01", label: "GINI", meta: "Local Intelligence", href: "/gini" },
  { code: "02", label: "TYPE.IN", meta: "New Launch", href: "/type-in" },
  { code: "03", label: "Sangeet", meta: "Music & Jam", href: "/sangeet" },
  { code: "04", label: "VIDYA × SPACE", meta: "Cosmos", href: "/space" },
];

export default function Home() {
  return (
    <>
      {/* ── ARCHITECTURAL HERO ────────────────────────────────── */}
      <section className="relative flex min-h-[88vh] flex-col justify-between overflow-hidden px-6 pb-8 pt-20 md:min-h-screen md:px-12 md:pb-10 md:pt-16 lg:px-16">
        {/* Precision hairline grid fading quietly toward edges */}
        <div
          aria-hidden
          className="bg-arch-grid pointer-events-none absolute inset-0 opacity-[0.38] [mask-image:radial-gradient(ellipse_75%_65%_at_60%_40%,#000_25%,transparent_80%)]"
        />

        <div className="relative mx-auto my-auto grid w-full max-w-content items-center gap-10 py-8 lg:grid-cols-12 lg:gap-12">
          <div className="stagger lg:col-span-7">
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-text-s sm:text-[11px] sm:tracking-[0.22em]">
              Independent Intelligence · Made in India
            </p>

            <h1 className="mt-4 text-[clamp(52px,9vw,96px)] font-bold leading-[0.96] tracking-[-0.035em] text-charcoal">
              VIDYA
            </h1>

            {/* Thin saffron marker */}
            <div aria-hidden className="mt-5 h-[2px] w-12 bg-saffron" />

            <p className="mt-6 max-w-[520px] text-lg leading-relaxed text-charcoal md:text-xl">
              Everything begins with knowledge.
            </p>
            <p className="mt-2 max-w-[520px] text-[15px] leading-relaxed text-text-s">
              Built in India. Built to last — an independent suite spanning
              local AI, tactile writing, music rooms, biology, planning, and
              symbolic math.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/gini" className="btn-primary">
                Open GINI →
              </Link>
              <Link href="/type-in" className="btn-secondary gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-saffron" />
                <span>Try TYPE.IN</span>
              </Link>
              <a
                href="#about"
                className="inline-flex h-11 items-center justify-center rounded-full border border-brdr px-4 text-[13px] font-medium text-charcoal transition-colors duration-150 hover:border-text-s hover:bg-cream md:h-10"
              >
                Architecture ↓
              </a>
            </div>
          </div>

          {/* Right editorial system overview card (desktop architectural balance) */}
          <div className="hidden lg:col-span-5 lg:block">
            <div className="overflow-hidden rounded-xl border border-brdr bg-card">
              <div className="flex items-center justify-between border-b border-brdr bg-cream px-5 py-3">
                <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-text-s">
                  VIDYA Workspace · 07 Instruments
                </span>
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] text-sage-dk">
                  <span className="h-1.5 w-1.5 rounded-full bg-sage" />
                  Ready
                </span>
              </div>
              <div className="divide-y divide-brdr">
                {[
                  {
                    idx: "01",
                    title: "GINI · Local AI",
                    note: "Anna-1 engine, RAG & memory",
                    href: "/gini",
                  },
                  {
                    idx: "02",
                    title: "TYPE.IN · Typewriter",
                    note: "Carriage rail & 2x JPG export",
                    href: "/type-in",
                    highlight: true,
                  },
                  {
                    idx: "03",
                    title: "Sangeet · Audio & Jam",
                    note: "6-digit room host sync",
                    href: "/sangeet",
                  },
                  {
                    idx: "04",
                    title: "Bio, Planner & Calc",
                    note: "On-device tools & camera OCR",
                    href: "/calculator",
                  },
                ].map((row) => (
                  <Link
                    key={row.idx}
                    href={row.href}
                    className="group flex items-center justify-between gap-4 px-5 py-3.5 transition-colors duration-150 hover:bg-cream"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-mono text-[10px] tabular-nums text-text-s">
                        {row.idx}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-[13px] font-semibold text-charcoal">
                            {row.title}
                          </span>
                          {row.highlight && (
                            <span className="h-1.5 w-1.5 rounded-full bg-saffron" />
                          )}
                        </div>
                        <span className="block truncate text-[12px] text-text-s">
                          {row.note}
                        </span>
                      </div>
                    </div>
                    <span className="font-mono text-[11px] text-text-s transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-charcoal">
                      →
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom system index strip */}
        <div className="relative mx-auto w-full max-w-content">
          <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-brdr bg-brdr lg:grid-cols-4">
            {HERO_INDEX.map((item) => (
              <Link
                key={item.code}
                href={item.href}
                className="group flex flex-col justify-between gap-2 bg-bg px-4 py-3.5 transition-colors duration-150 hover:bg-cream"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] tracking-[0.14em] text-text-s">
                    {item.code}
                  </span>
                  <span className="font-mono text-[11px] text-text-s transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-charcoal">
                    →
                  </span>
                </div>
                <div>
                  <span className="block text-[13px] font-semibold text-charcoal">
                    {item.label}
                  </span>
                  <span className="mt-0.5 block font-mono text-[10px] text-text-s">
                    {item.meta}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ── NEW LAUNCH: TYPE.IN ───────────────────────────────── */}
      <TypeInLaunchBanner />

      {/* ── ABOUT / COGNITIVE MATRIX ──────────────────────────── */}
      <section
        id="about"
        className="border-t border-brdr px-6 py-20 md:px-12 md:py-24"
      >
        <Reveal className="mx-auto max-w-content">
          <div className="grid gap-8 md:grid-cols-12">
            <div className="md:col-span-6">
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-text-s">
                02 · Cognitive Architecture
              </p>
              <h2 className="mt-2 text-3xl font-bold leading-tight tracking-[-0.02em] text-charcoal md:text-4xl">
                Everything begins with knowledge.
              </h2>
            </div>
            <p className="self-end text-[15px] leading-relaxed text-text-s md:col-span-6">
              VIDYA builds independent software and intelligence — from a
              local-first AI assistant to focused tools for writing, music,
              biology, planning, and mathematics. Made in India, made
              affordable, made to last.
            </p>
          </div>

          <div className="mt-12 grid gap-px overflow-hidden rounded-xl border border-brdr bg-brdr sm:grid-cols-2 lg:grid-cols-4">
            {CAPABILITIES.map((m, idx) => (
              <BrainModule
                key={m.label}
                index={idx}
                label={m.label}
                description={m.description}
              />
            ))}
          </div>
        </Reveal>
      </section>

      {/* ── GINI SHOWCASE ─────────────────────────────────────── */}
      <section className="border-t border-brdr bg-cream px-6 py-20 md:px-12 md:py-24">
        <Reveal className="mx-auto grid max-w-content items-center gap-12 md:grid-cols-2">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-text-s">
              Local Intelligence Interface
            </p>
            <h2 className="mt-2 text-3xl font-bold leading-tight tracking-[-0.02em] text-charcoal md:text-4xl">
              Meet GINI
            </h2>
            <p className="mt-4 max-w-prose text-[15px] leading-relaxed text-text-s">
              GINI runs on VIDYA&apos;s local backend powered by{" "}
              <code className="font-mono text-[13px] text-charcoal">
                anna-1
              </code>
              , persistent memory, local document search, and exact offline
              arithmetic. No setup, no third-party key wall — open it and start
              asking.
            </p>
            <Link href="/gini" className="btn-primary mt-8 inline-flex">
              Open GINI →
            </Link>
          </div>
          <GiniPreview />
        </Reveal>
      </section>

      {/* ── WEBSITE APPS — HORIZONTAL SLIDING FEATURE BOXES ───── */}
      <AppsFeatureShowcase />

      <Footer />
    </>
  );
}
