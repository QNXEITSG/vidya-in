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

// TODO (Stage 1 OPEN QUESTION): Review whether server-side d:\vidya\gini backend
// implements Decision Making, Verification, Learning, or Attention beyond frontend/API code.

const SECTIONS = [
  {
    title: "The Cognitive Core",
    body: "VIDYA Lab outlines our target cognitive architecture — a loop designed to turn input into understanding, understanding into structured reasoning, and reasoning into helpful action. Several modules ship in active tools today, while deeper autonomous capabilities remain under active engineering.",
  },
  {
    title: "Knowledge",
    body: "Our architecture aims to keep knowledge structured rather than buried inside unverified chat history. Explicit local memory facts and local document search already run when connected to a local GINI backend; automated contradiction checking and cross-session graph revision remain planned.",
  },
  {
    title: "Reasoning",
    body: "Reasoning in VIDYA is designed to pair language models with deterministic engines wherever precision matters — such as step-by-step symbolic calculus in CALCULATOR and strict RPN arithmetic in GINI. General multi-step logic verification remains an active research goal.",
  },
  {
    title: "Verification & Learning",
    body: "Our long-term architecture aims to check outputs against reality and fold verified outcomes back into structured memory so future plans start stronger. Until automated end-to-end verification is confirmed in code, GINI's conversational responses should always be independently checked by users.",
  },
];

type CapabilityStatus = {
  capability: string;
  status: "Ships today" | "Partial" | "Planned";
  evidence: string;
};

const CAPABILITY_ROADMAP: CapabilityStatus[] = [
  {
    capability: "Understanding",
    status: "Partial",
    evidence: "Intent routing & math fast-path rules ship today; deep semantic parsing is Planned.",
  },
  {
    capability: "Knowledge",
    status: "Partial",
    evidence: "Explicit fact memory (vidya-gini-facts-v1) & local docs reader exist; knowledge graph is Planned.",
  },
  {
    capability: "Reasoning",
    status: "Partial",
    evidence: "Deterministic math in CALCULATOR & GINI ships today; open-domain logic verification is Planned.",
  },
  {
    capability: "Planning",
    status: "Partial",
    evidence: "PLANNER generates milestone schedules today; autonomous agentic execution planning is Planned.",
  },
  {
    capability: "Decision Making",
    status: "Planned",
    evidence: "Automated multi-option weighing loop is not yet implemented in the frontend or API routes.",
  },
  {
    capability: "Execution",
    status: "Planned",
    evidence: "Closed-loop external tool execution is not shipped in this release.",
  },
  {
    capability: "Verification",
    status: "Planned",
    evidence: "Aims to check outputs against reality automatically; deterministic checks exist for math only.",
  },
  {
    capability: "Learning",
    status: "Planned",
    evidence: "Automated post-task feedback loop updating structured memory is not yet implemented.",
  },
  {
    capability: "Memory",
    status: "Ships today",
    evidence: "Local browser memory facts and self-hosted GINI session persistence ship today (off when offline).",
  },
  {
    capability: "Attention",
    status: "Planned",
    evidence: "Explicit salience/attention weighting engine cannot be confirmed in the current codebase.",
  },
  {
    capability: "Language",
    status: "Partial",
    evidence: "Relies on self-hosted anna-1 inference when connected, plus scripted fallback prompts offline.",
  },
  {
    capability: "Creativity",
    status: "Partial",
    evidence: "Generative prompts when connected + tactile creative tooling in TYPE.IN; automated novelty scoring is Planned.",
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
                VIDYA Lab · Architecture &amp; Roadmap
              </p>
              <h1 className="mt-2 text-3xl font-bold leading-tight tracking-tight text-charcoal md:text-4xl">
                Intelligence Research &amp; Architecture
              </h1>
              <p className="mt-4 leading-relaxed text-text-s">
                This page documents the design goals behind VIDYA&apos;s AI
                architecture and honestly separates what ships in code today from
                capabilities that remain planned roadmap research.
              </p>
            </div>

            {/* Capability diagram — hairline matrix */}
            <div
              id="architecture"
              aria-label="Diagram: the twelve capabilities in VIDYA's target AI architecture"
              className="mt-10 scroll-mt-6 overflow-hidden rounded-xl border border-brdr bg-card"
            >
              <div className="flex items-center justify-between border-b border-brdr bg-cream px-4 py-2.5">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-text-s">
                  Target Cognitive Architecture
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
              <p className="mt-3 px-4 pb-3 text-center text-[11px] text-text-s">
                Twelve design-goal capabilities — intended to connect
                understanding, knowledge, reasoning, and verification over time.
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

            <Reveal delay={200}>
              <section aria-labelledby="roadmap-heading">
                <h2
                  id="roadmap-heading"
                  className="text-2xl font-semibold text-charcoal"
                >
                  Ships today vs Roadmap
                </h2>
                <p className="mt-2 text-[14px] text-text-s">
                  Current implementation status across all twelve capabilities in
                  this repository.
                </p>
                <div
                  tabIndex={0}
                  role="region"
                  aria-label="Ships today versus Roadmap capability table"
                  className="mt-4 overflow-x-auto rounded-xl border border-brdr bg-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage"
                >
                  <table className="w-full border-collapse text-left text-[13px]">
                    <thead>
                      <tr className="border-b border-brdr bg-cream font-mono text-[10px] uppercase tracking-[0.14em] text-text-s">
                        <th scope="col" className="px-4 py-3 font-semibold">
                          Capability
                        </th>
                        <th scope="col" className="px-4 py-3 font-semibold">
                          Status
                        </th>
                        <th scope="col" className="px-4 py-3 font-semibold">
                          Codebase Notes
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-brdr">
                      {CAPABILITY_ROADMAP.map((row) => (
                        <tr key={row.capability} className="align-top">
                          <th
                            scope="row"
                            className="whitespace-nowrap px-4 py-3 font-semibold text-charcoal"
                          >
                            {row.capability}
                          </th>
                          <td className="whitespace-nowrap px-4 py-3 font-mono text-[11px]">
                            <span
                              className={`inline-block rounded-full border px-2 py-0.5 ${
                                row.status === "Ships today"
                                  ? "border-sage/50 bg-cream text-sage-dk"
                                  : row.status === "Partial"
                                    ? "border-saffron/50 bg-cream text-saffron"
                                    : "border-brdr bg-bg text-text-s"
                              }`}
                            >
                              {row.status}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-text-s">
                            {row.evidence}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </Reveal>
          </div>

          <Reveal>
            <div className="mt-16 border-t border-brdr pt-10">
              <p className="text-charcoal">
                Try what ships today across GINI, CALCULATOR, PLANNER, and the
                rest of the suite.
              </p>
              <Link href="/gini" className="btn-primary mt-5 inline-flex">
                Open GINI to explore what runs today
              </Link>
            </div>
          </Reveal>
        </div>
      </section>
      <Footer />
    </>
  );
}
