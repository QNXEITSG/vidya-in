import type { Metadata } from "next";
import Link from "next/link";
import Footer from "@/components/Footer";
import Reveal from "@/components/Reveal";

export const metadata: Metadata = {
  title: "VIDYA Lab — Intelligence Research & Architecture",
  description:
    "The VIDYA cognitive architecture: the cognitive core, knowledge system, reasoning, and the learning loop.",
};

const DIAGRAM = `
                        ┌───────────────────┐
                        │    VIDYA BRAIN    │
                        └─────────┬─────────┘
            ┌─────────────┬───────┴─────┬─────────────┐
      ┌─────▼─────┐ ┌─────▼─────┐ ┌─────▼─────┐ ┌─────▼─────┐
      │ UNDERSTAND│ │ KNOWLEDGE │ │  REASON-  │ │ PLANNING  │
      │    ING    │ │  SYSTEM   │ │    ING    │ │           │
      └─────┬─────┘ └─────┬─────┘ └─────┬─────┘ └─────┬─────┘
            └─────────────┴──────┬──────┴─────────────┘
                          ┌──────▼──────┐
                          │  EXECUTION  │
                          └──────┬──────┘
                          ┌──────▼───────┐   ┌───────────────┐
                          │ VERIFICATION ├──▶│ LEARNING LOOP │
                          └──────┬───────┘   └───────┬───────┘
                                 │                   │
                                 └─────────┬─────────┘
                                   back to knowledge —
                                      the loop repeats
`;

const SECTIONS = [
  {
    title: "The Cognitive Core",
    body: "At the center of VIDYA sits the cognitive core — the loop that turns input into understanding, understanding into reasoning, and reasoning into action. Every capability in the brain exists to serve this loop. Nothing in VIDYA is decorative; every module earns its place by making the loop sharper.",
  },
  {
    title: "Knowledge System",
    body: "VIDYA's knowledge is structured, not a pile of text. Facts, relations, and outcomes are stored so they can be retrieved by meaning, checked for consistency, and revised when reality disagrees. Knowledge that cannot be verified is marked as such — the system knows what it does not know.",
  },
  {
    title: "Reasoning",
    body: "Reasoning in VIDYA is multi-step and explicit. Questions are decomposed, evidence is gathered, alternatives are weighed, and each step is checked before the next begins. The goal is not fluent answers — it is correct ones.",
  },
  {
    title: "Learning Loop",
    body: "After every task, verification compares what VIDYA did with what actually happened. The difference is folded back into the knowledge system, so the next plan starts smarter. Learning is a property of the architecture, not an afterthought.",
  },
];

export default function LabPage() {
  return (
    <>
      <section className="px-6 py-16 md:px-12 md:py-20">
        <div className="mx-auto max-w-prose">
          <Reveal>
            <h1 className="text-3xl font-bold leading-tight text-charcoal md:text-4xl">
              VIDYA Lab — Intelligence Research &amp; Architecture
            </h1>
            <p className="mt-5 leading-relaxed text-text-s">
              This page documents how VIDYA thinks. It is written for curious
              visitors who want to understand the depth of the project — the
              cognitive architecture, the experiments, and the VIDYA Brain
              concept. It is a working document, not marketing copy.
            </p>

            {/* ASCII architecture diagram */}
            <pre
              aria-label="VIDYA Brain architecture diagram"
              className="mt-10 overflow-x-auto rounded-xl border border-brdr bg-cream p-5 font-mono text-[13px] leading-relaxed text-charcoal md:p-6"
            >
              {DIAGRAM}
            </pre>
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
