import Link from "next/link";
import Footer from "@/components/Footer";
import BrainModule from "@/components/BrainModule";
import GiniPreview from "@/components/GiniPreview";
import Reveal from "@/components/Reveal";
import TypeInLaunchBanner from "@/components/TypeInLaunchBanner";
import AppsFeatureShowcase from "@/components/AppsFeatureShowcase";
import { CAPABILITIES } from "@/lib/capabilities";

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
      <section className="relative flex min-h-[88vh] flex-col justify-between overflow-hidden px-6 pb-8 pt-24 md:min-h-screen md:px-12 md:pb-10 md:pt-20 lg:px-16">
        {/* Precision hairline grid fading quietly toward edges */}
        <div
          aria-hidden
          className="bg-arch-grid pointer-events-none absolute inset-0 opacity-[0.42] [mask-image:radial-gradient(ellipse_75%_65%_at_60%_40%,#000_25%,transparent_80%)]"
        />

        <div className="stagger relative mx-auto my-auto w-full max-w-content py-10">
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-text-s">
            Independent Intelligence · Made in India
          </p>

          <h1 className="mt-4 text-[clamp(48px,9vw,92px)] font-bold leading-[0.98] tracking-[-0.03em] text-charcoal">
            VIDYA
          </h1>

          {/* Thin saffron marker */}
          <div aria-hidden className="mt-5 h-[2px] w-12 bg-saffron" />

          <p className="mt-6 max-w-[540px] text-lg leading-relaxed text-charcoal md:text-xl">
            Everything begins with knowledge.
          </p>
          <p className="mt-2 max-w-[540px] text-[15px] leading-relaxed text-text-s">
            Built in India. Built to last — an independent suite spanning local
            AI, tactile writing, music rooms, biology, planning, and symbolic
            math.
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-3">
            <Link href="/gini" className="btn-primary">
              Open GINI →
            </Link>
            <Link href="/type-in" className="btn-secondary gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-saffron" />
              <span>Try TYPE.IN</span>
            </Link>
            <a href="#about" className="btn-ghost">
              Architecture
            </a>
          </div>
        </div>

        {/* Bottom system index strip */}
        <div className="relative mx-auto w-full max-w-content">
          <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-brdr bg-brdr lg:grid-cols-4">
            {HERO_INDEX.map((item) => (
              <Link
                key={item.code}
                href={item.href}
                className="group flex items-center justify-between gap-3 bg-bg px-4 py-3 transition-colors duration-150 hover:bg-cream"
              >
                <div className="min-w-0">
                  <span className="block font-mono text-[10px] tracking-[0.14em] text-text-s">
                    {item.code}
                  </span>
                  <span className="block truncate whitespace-nowrap text-[13px] font-semibold text-charcoal">
                    {item.label}
                  </span>
                </div>
                <span className="shrink-0 whitespace-nowrap font-mono text-[10px] text-text-s transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-charcoal">
                  {item.meta} →
                </span>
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
              GINI runs on VIDYA&apos;s local backend with Ollama (
              <code className="font-mono text-[13px] text-charcoal">
                anna-1
              </code>
              ), persistent memory, local document search, and exact offline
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
