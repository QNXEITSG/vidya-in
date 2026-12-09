import type { Metadata } from "next";
import Link from "next/link";
import Footer from "@/components/Footer";
import Reveal from "@/components/Reveal";
import { CAPABILITIES } from "@/lib/capabilities";
import { buildPageMetadata } from "@/lib/metadata";

export const metadata: Metadata = buildPageMetadata({
  title: "VIDYA Lab — Cognitive AI Architecture",
  description:
    "Twelve cognitive capabilities behind GINI — understanding, structured knowledge, reasoning, planning, verification, and learning goals.",
  path: "/lab",
  ogImage: "/og/lab.png",
  ogAlt: "VIDYA Lab twelve cognitive capabilities overview",
});

const SECTIONS = [
  {
    title: "The Cognitive Core",
    body: "At the center of VIDYA's AI sits the cognitive core — the loop that turns input into understanding, understanding into reasoning, and reasoning into action. Every capability below exists to serve this loop. Nothing is decorative; every capability earns its place by making the loop sharper.",
  },
  {
    title: "Knowledge",
    body: "Knowledge in VIDYA's AI is structured, not a pile of text. Facts, relations, and outcomes are stored so they can be retrieved by meaning, checked for consistency, and revised when reality disagrees. Knowledge that cannot be verified is marked as such — the system knows what it does not know.",
  },
  {
    title: "Reasoning",
    body: "Reasoning in VIDYA's AI is multi-step and explicit. Questions are decomposed, evidence is gathered, alternatives are weighed, and each step is checked before the next begins. The goal is not fluent answers — it is correct ones.",
  },
  {
    title: "Learning",
    body: "After every task, verification compares what the AI did with what actually happened. The difference is folded back into knowledge, so the next plan starts smarter. Learning is a property of the architecture, not an afterthought.",
  },
];

export default function LabPage() {
  return (
    <>
      <section className="px-6 pb-16 pt-20 md:px-12 md:py-20">
        <div className="mx-auto max-w-prose">
          <Reveal>
            <div id="philosophy" className="scroll-mt-6">
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-text-s">
                VIDYA Lab · Architecture
              </p>
              <h1 className="mt-2 text-3xl font-bold leading-tight tracking-tight text-charcoal md:text-4xl">
                Intelligence Research &amp; Architecture
              </h1>
              <p className="mt-4 leading-relaxed text-text-s">
                This page documents how VIDYA&apos;s AI thinks. It is written
                for curious visitors who want to understand the architecture
                behind GINI, VIDYA&apos;s AI assistant — the capabilities it
                works through, and how they connect. It is a working document,
                not marketing copy.
              </p>
            </div>

            {/* Capability diagram — hairline matrix */}
            <div
              id="architecture"
              aria-label="Diagram: the twelve capabilities describing how VIDYA's AI thinks"
              className="mt-10 scroll-mt-6 overflow-hidden rounded-xl border border-brdr bg-card"
            >
              <div className="flex items-center justify-between border-b border-brdr bg-cream px-4 py-2.5">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-text-s">
                  How VIDYA&apos;s AI thinks
                </span>
                <span className="font-mono text-[10px] text-text-s">
                  12 Modules
                </span>
              </div>
              <div className="grid grid-cols-2 gap-px bg-brdr sm:grid-cols-3 lg:grid-cols-4">
                {CAPABILITIES.map((c, idx) => (
                  <div
                    key={c.label}
                    className="flex flex-col justify-between bg-card px-3.5 py-3 transition-colors duration-150 hover:bg-cream"
                  >
                    <span className="font-mono text-[10px] text-text-s">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <span className="mt-1.5 text-xs font-semibold tracking-tight text-charcoal">
                      {c.label}
                    </span>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-center text-[11px] text-text-s">
                Twelve capabilities, one loop — understanding feeding knowledge,
                knowledge feeding reasoning, reasoning feeding action, and every
                outcome folding back into learning.
              </p>
            </div>
          </Reveal>

          <div className="mt-14 space-y-12">
            {SECTIONS.map((s, i) => (
              <Reveal key={s.title} delay={i * 60}>
                <section>
                  <h2 className="text-2xl font-semibold text-charcoal">
                    {s.title}
                  </h2>
                  <p className="mt-3 leading-relaxed text-text-s">{s.body}</p>
                </section>
              </Reveal>
            ))}
          </div>

          <Reveal>
            <div className="mt-16 border-t border-brdr pt-10">
              <p className="text-charcoal">
                The best way to understand the architecture is to use it.
              </p>
              <Link href="/gini" className="btn-primary mt-5 inline-flex">
                Open GINI to explore the intelligence
              </Link>
            </div>
          </Reveal>
        </div>
      </section>
      <Footer />
    </>
  );
}
