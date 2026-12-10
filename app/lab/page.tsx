import type { Metadata } from "next";
import Link from "next/link";
import Footer from "@/components/Footer";
import JsonLd from "@/components/JsonLd";
import {
  CAPABILITIES_DATA,
  LAB_GLOSSARY,
  LAB_LAST_UPDATED,
} from "@/data/capabilities";
import { REPO_URL } from "@/data/footer";
import { buildBreadcrumbJsonLd } from "@/lib/jsonld";
import { buildPageMetadata } from "@/lib/metadata";

export const metadata: Metadata = buildPageMetadata({
  title: "VIDYA Lab — Cognitive AI Architecture",
  description:
    "Twelve cognitive capabilities behind GINI — understanding, structured knowledge, reasoning, planning, verification goals, and honest release status.",
  path: "/lab",
  ogImage: "/og/lab.png",
  ogAlt: "VIDYA Lab twelve cognitive capabilities overview",
});

const PRINCIPLES = [
  {
    id: "cognitive-core",
    title: "The Cognitive Core",
    body: "VIDYA Lab outlines our target cognitive architecture — a loop designed to turn input into understanding, understanding into structured reasoning, and reasoning into helpful action. Several modules ship in active tools today, while deeper autonomous capabilities remain under active engineering.",
  },
  {
    id: "knowledge-module",
    title: "Knowledge",
    body: "Our architecture aims to keep knowledge structured rather than buried inside unverified chat history. Explicit user-managed memory facts and local document search already run when connected to a local GINI backend; automated contradiction checking and cross-session graph revision remain planned.",
  },
  {
    id: "reasoning-module",
    title: "Reasoning",
    body: "Reasoning in VIDYA pairs language models with deterministic engines wherever precision matters — such as step-by-step symbolic calculus in CALCULATOR and strict RPN arithmetic in GINI. General multi-step logic verification remains an active research goal.",
  },
  {
    id: "verification-learning",
    title: "Verification & Learning",
    body: "Our long-term architecture aims to check outputs against reality and fold verified outcomes back into structured memory so future plans start stronger. Until automated end-to-end verification ships in code, open-ended responses should always be independently checked by users.",
  },
];

const TOC_LINKS = [
  { href: "#cognitive-loop", label: "Cognitive Loop Diagram" },
  { href: "#architecture", label: "Twelve Capabilities" },
  { href: "#principles", label: "Design Principles" },
  { href: "#roadmap", label: "Ships Today vs Roadmap" },
  { href: "#glossary", label: "Glossary" },
];

export default function LabPage() {
  const shipsCount = CAPABILITIES_DATA.filter((c) => c.status === "Ships today").length;
  const partialCount = CAPABILITIES_DATA.filter((c) => c.status === "Partial").length;
  const plannedCount = CAPABILITIES_DATA.filter((c) => c.status === "Planned").length;

  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "VIDYA Lab", path: "/lab" },
        ])}
      />
      <section className="px-6 pb-16 pt-20 md:px-12 md:py-20">
        <div className="mx-auto max-w-prose">
          <div id="philosophy" className="scroll-mt-24">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-text-s">
              VIDYA Lab · Architecture &amp; Roadmap · Last updated {LAB_LAST_UPDATED}
            </p>
            <h1 className="mt-2 text-3xl font-bold leading-tight tracking-tight text-charcoal md:text-4xl">
              Intelligence Research &amp; Architecture
            </h1>
            <p className="mt-4 leading-relaxed text-text-s">
              In under a minute: GINI ships local memory, deterministic RPN math, and local
              document chat (when paired with a local backend), alongside deterministic
              calculators and sequence tools across VIDYA apps. Currently{" "}
              <strong className="font-semibold text-charcoal">{shipsCount} module</strong> ships in
              full,{" "}
              <strong className="font-semibold text-charcoal">{partialCount} modules</strong> ship
              partially, and{" "}
              <strong className="font-semibold text-charcoal">{plannedCount} modules</strong> remain
              planned research.
            </p>
          </div>

          {/* Table of contents */}
          <nav
            aria-label="Lab page sections"
            className="mt-8 rounded-xl border border-brdr bg-card p-4"
          >
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-text-s">
              On this page
            </p>
            <ul className="mt-2.5 flex flex-wrap gap-2">
              {TOC_LINKS.map((item) => (
                <li key={item.href}>
                  <a
                    href={item.href}
                    className="inline-flex items-center rounded-full border border-brdr bg-bg px-3 py-1 text-xs font-medium text-charcoal transition-colors hover:border-sage hover:text-sage-dk"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          {/* Accessible inline SVG Cognitive Loop Diagram */}
          <section
            id="cognitive-loop"
            aria-labelledby="cognitive-loop-heading"
            className="mt-10 scroll-mt-24 rounded-xl border border-brdr bg-card p-5"
          >
            <h2
              id="cognitive-loop-heading"
              className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-charcoal"
            >
              Cognitive Loop
            </h2>
            <div
              tabIndex={0}
              role="region"
              aria-label="Cognitive loop flow diagram"
              className="mt-4 overflow-x-auto rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage"
            >
              <svg
                role="img"
                aria-labelledby="cognitive-loop-svg-title cognitive-loop-svg-desc"
                viewBox="0 0 680 180"
                className="h-auto w-full min-w-[520px] text-charcoal"
              >
                <title id="cognitive-loop-svg-title">
                  VIDYA target five-stage cognitive loop diagram
                </title>
                <desc id="cognitive-loop-svg-desc">
                  Flow diagram connecting Stage 1 Input &amp; Understanding to Stage 2 Memory
                  &amp; Docs, Stage 3 Deterministic Reasoning or anna-1 Inference, Stage 4
                  Action &amp; Planning, and Stage 5 Verification &amp; Learning (Planned loop back
                  to Memory).
                </desc>
                <defs>
                  <marker
                    id="lab-arrow"
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="currentColor" opacity="0.65" />
                  </marker>
                </defs>

                {[
                  { x: 12, label: "1. Input", sub: "Parse & route" },
                  { x: 146, label: "2. Memory", sub: "Facts & docs" },
                  { x: 280, label: "3. Reason", sub: "Math & anna-1" },
                  { x: 414, label: "4. Output", sub: "Plans & tools" },
                  { x: 548, label: "5. Verify", sub: "Planned check" },
                ].map((node, i) => (
                  <g key={node.label}>
                    <rect
                      x={node.x}
                      y={28}
                      width={116}
                      height={74}
                      rx={12}
                      fill="var(--bg)"
                      stroke={i === 4 ? "var(--saffron)" : "var(--sage)"}
                      strokeWidth="1.5"
                      strokeDasharray={i === 4 ? "4 3" : undefined}
                    />
                    <text
                      x={node.x + 58}
                      y={58}
                      textAnchor="middle"
                      fontSize="12"
                      fontWeight="700"
                      fill="currentColor"
                    >
                      {node.label}
                    </text>
                    <text
                      x={node.x + 58}
                      y={79}
                      textAnchor="middle"
                      fontSize="10"
                      fill="var(--text-s)"
                    >
                      {node.sub}
                    </text>
                    {i < 4 && (
                      <line
                        x1={node.x + 116}
                        y1={65}
                        x2={node.x + 144}
                        y2={65}
                        stroke="currentColor"
                        strokeOpacity="0.65"
                        strokeWidth="1.5"
                        markerEnd="url(#lab-arrow)"
                      />
                    )}
                  </g>
                ))}

                {/* Planned feedback loop */}
                <path
                  d="M 606 102 L 606 144 L 204 144 L 204 104"
                  fill="none"
                  stroke="var(--saffron)"
                  strokeWidth="1.5"
                  strokeDasharray="4 4"
                  markerEnd="url(#lab-arrow)"
                />
                <text
                  x="405"
                  y="162"
                  textAnchor="middle"
                  fontSize="10"
                  fill="var(--text-s)"
                >
                  Planned feedback loop: verified outcomes update structured memory
                </text>
              </svg>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-text-s">
              Text summary: Inputs pass through explicit browser memory &amp; optional local docs,
              then route into deterministic engines (arithmetic, calculus, bioinformatics,
              schedules) or connected `anna-1` inference. Automated verification and closed-loop
              learning back into memory are planned (dashed).
            </p>
          </section>

          {/* Twelve capabilities matrix */}
          <section
            id="architecture"
            aria-label="Twelve capabilities in VIDYA's target AI architecture"
            className="mt-10 scroll-mt-24 overflow-hidden rounded-xl border border-brdr bg-card"
          >
            <div className="flex items-center justify-between border-b border-brdr bg-cream px-4 py-2.5">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-text-s">
                Target Cognitive Architecture
              </span>
              <span className="font-mono text-[10px] text-text-s">
                {CAPABILITIES_DATA.length} Modules
              </span>
            </div>
            <div className="grid grid-cols-1 gap-px bg-brdr sm:grid-cols-2 lg:grid-cols-3">
              {CAPABILITIES_DATA.map((c, idx) => (
                <div
                  key={c.id}
                  id={c.id}
                  className="scroll-mt-24 flex flex-col justify-between bg-card px-4 py-3.5 transition-colors duration-150 hover:bg-cream"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] text-text-s">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <span className="font-mono text-[10px] text-text-s">
                      {c.status}
                    </span>
                  </div>
                  <h3 className="mt-1.5 text-sm font-semibold tracking-tight text-charcoal">
                    {c.label}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-text-s">
                    {c.aim}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Design principles */}
          <div id="principles" className="mt-14 scroll-mt-24 space-y-10">
            {PRINCIPLES.map((s) => (
              <section key={s.id} id={s.id} className="scroll-mt-24">
                <h2 className="text-2xl font-semibold text-charcoal">
                  {s.title}
                </h2>
                <p className="mt-3 leading-relaxed text-text-s">{s.body}</p>
              </section>
            ))}

            {/* Ships today vs Roadmap table */}
            <section
              id="roadmap"
              aria-labelledby="roadmap-heading"
              className="scroll-mt-24"
            >
              <h2
                id="roadmap-heading"
                className="text-2xl font-semibold text-charcoal"
              >
                Ships today vs Roadmap
              </h2>
              <p className="mt-2 text-[14px] text-text-s">
                Every row below is verified directly against the current repository code.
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
                        Codebase Evidence
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-brdr">
                    {CAPABILITIES_DATA.map((row) => (
                      <tr key={row.id} className="align-top">
                        <th
                          scope="row"
                          className="whitespace-nowrap px-4 py-3 font-semibold text-charcoal"
                        >
                          {row.label}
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

            {/* Glossary */}
            <section
              id="glossary"
              aria-labelledby="glossary-heading"
              className="scroll-mt-24 rounded-xl border border-brdr bg-card p-5"
            >
              <h2
                id="glossary-heading"
                className="text-xl font-semibold text-charcoal"
              >
                Glossary
              </h2>
              <dl className="mt-4 space-y-3 text-sm">
                {LAB_GLOSSARY.map((item) => (
                  <div key={item.term}>
                    <dt className="font-mono text-xs font-bold uppercase tracking-[0.1em] text-charcoal">
                      {item.term}
                    </dt>
                    <dd className="mt-0.5 leading-relaxed text-text-s">
                      {item.definition}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          </div>

          <div className="mt-14 flex flex-wrap items-center gap-3 border-t border-brdr pt-10">
            <Link href="/gini" className="btn-primary">
              Open GINI to explore what runs today
            </Link>
            <a
              href={REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary"
            >
              Inspect source on GitHub →
            </a>
          </div>
        </div>
      </section>
      <Footer />
    </>
  );
}
