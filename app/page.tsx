import type { Metadata } from "next";
import Link from "next/link";
import Footer from "@/components/Footer";
import GiniPreview from "@/components/GiniPreview";
import LazyTypeInSpecimen from "@/components/LazyTypeInSpecimen";
import StatusBadge from "@/components/StatusBadge";
import { APPS, getAppCounts } from "@/data/apps";
import { CAPABILITIES_DATA } from "@/data/capabilities";
import { CHANGELOG_ENTRIES } from "@/data/changelog";
import { COPY } from "@/data/copy";
import { REPO_URL } from "@/data/footer";
import { buildPageMetadata, SITE_URL } from "@/lib/metadata";

export const metadata: Metadata = buildPageMetadata({
  title: "VIDYA — Independent Software & Local AI",
  description:
    "Built in India. An independent software suite spanning GINI local AI, TYPE.IN writing studio, Sangeet music rooms, biology, planning, math & space.",
  path: "/",
  ogImage: "/og/home.png",
  ogAlt: "VIDYA — Everything begins with knowledge, architectural preview card",
});

const ORGANIZATION_LD = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "VIDYA",
  url: `${SITE_URL}/`,
  logo: `${SITE_URL}/icon-512.png`,
  sameAs: [REPO_URL, "https://www.instagram.com/qnxeitsg/"],
};

export default function Home() {
  const counts = getAppCounts();
  const recentUpdates = CHANGELOG_ENTRIES.slice(0, 3);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(ORGANIZATION_LD) }}
      />

      {/* ── COMPACT FIRST-SCREEN HERO (fits cleanly inside 360x640) ── */}
      <section className="relative flex min-h-[calc(100dvh-64px)] flex-col justify-center overflow-hidden px-6 py-10 md:px-12 lg:px-16">
        <div
          aria-hidden
          className="bg-arch-grid pointer-events-none absolute inset-0 opacity-[0.34] [mask-image:radial-gradient(ellipse_75%_65%_at_60%_40%,#000_25%,transparent_80%)]"
        />

        <div className="stagger relative mx-auto w-full max-w-content">
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-text-s">
            Independent Intelligence · Made in India
          </p>

          <h1 className="fluid-h1 mt-3 font-bold text-charcoal">VIDYA</h1>

          <div aria-hidden className="mt-4 h-[2px] w-12 bg-saffron" />

          <p className="mt-5 max-w-prose text-lg leading-relaxed text-charcoal md:text-xl">
            {COPY.brand.tagline}
          </p>
          <p className="mt-2 max-w-prose text-base leading-relaxed text-text-s">
            Built in India. Built to last — an independent software suite
            spanning local AI, tactile writing, music rooms, biology, planning,
            mathematics, and cosmos exploration.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-4">
            <Link href="/gini" prefetch={false} className="btn-primary">
              Open GINI →
            </Link>
            <Link href="/type-in" prefetch={false} className="btn-secondary">
              Try TYPE.IN
            </Link>
            <a
              href="#about"
              className="text-sm font-medium text-charcoal underline underline-offset-4 transition-colors duration-fast hover:text-accent"
            >
              Architecture ↓
            </a>
          </div>
        </div>
      </section>

      {/* ── DATA-DRIVEN 7-APP RESPONSIVE GRID (single location, zero repeats) ── */}
      <section
        aria-labelledby="apps-grid-heading"
        className="border-t border-brdr bg-bg px-6 py-14 md:px-12 md:py-16"
      >
        <div className="mx-auto max-w-content">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.16em] text-text-s">
                01 · Workspace Suite
              </p>
              <h2
                id="apps-grid-heading"
                className="fluid-h2 mt-2 font-bold text-charcoal"
              >
                Seven focused instruments
              </h2>
            </div>
            <p className="max-w-md text-sm text-text-s">
              Every tool below runs in your browser today with transparent
              local storage and honest status labels.
            </p>
          </div>

          <ul className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {APPS.map((app) => (
              <li
                key={app.slug}
                className="flex flex-col justify-between overflow-hidden rounded-xl border border-brdr bg-card transition-colors duration-fast hover:border-text-s"
              >
                <div aria-hidden className={`h-1 w-full ${app.headerClass}`} />
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-bold tracking-tight text-charcoal">
                      {app.name}
                    </h3>
                    <StatusBadge kind={app.badge} />
                  </div>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-text-s">
                    {app.summary}
                  </p>
                  <div className="mt-5 flex items-center justify-between gap-2 border-t border-brdr pt-3.5">
                    <Link
                      href={app.href}
                      prefetch={false}
                      className="text-sm font-semibold text-charcoal underline underline-offset-4 transition-colors hover:text-accent"
                    >
                      Open {app.name} →
                    </Link>
                    {app.projectHref && (
                      <Link
                        href={app.projectHref}
                        prefetch={false}
                        className="font-mono text-xs text-text-s hover:text-charcoal"
                      >
                        Notes
                      </Link>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ── LAZY TYPE.IN SPECIMEN ──────────────────────────────────────── */}
      <LazyTypeInSpecimen />

      {/* ── CAPABILITIES AIMS (12 modules, accessible grid) ───────────── */}
      <section
        id="about"
        aria-labelledby="capabilities-heading"
        className="border-t border-brdr px-6 py-14 md:px-12 md:py-16"
      >
        <div className="mx-auto max-w-content">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.16em] text-text-s">
                02 · Cognitive Architecture
              </p>
              <h2
                id="capabilities-heading"
                className="fluid-h2 mt-2 font-bold text-charcoal"
              >
                Architecture design goals
              </h2>
            </div>
            <Link
              href="/lab"
              prefetch={false}
              className="text-sm font-semibold text-charcoal underline underline-offset-4 hover:text-accent"
            >
              Read VIDYA Lab &amp; Ships-today roadmap →
            </Link>
          </div>

          <ul className="mt-8 grid gap-px overflow-hidden rounded-xl border border-brdr bg-brdr sm:grid-cols-2 lg:grid-cols-4">
            {CAPABILITIES_DATA.map((c, idx) => (
              <li key={c.id} className="flex flex-col bg-card p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-[0.1em] text-charcoal">
                    {c.label}
                  </span>
                  <span className="font-mono text-[11px] tabular-nums text-text-s">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-text-s">
                  {c.aim}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ── GINI STATIC EXAMPLE + REAL TRY IT CTA ──────────────────────── */}
      <section
        aria-labelledby="gini-example-heading"
        className="border-t border-brdr bg-cream px-6 py-14 md:px-12 md:py-16"
      >
        <div className="mx-auto grid max-w-content items-center gap-10 md:grid-cols-2">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-text-s">
              Local Intelligence Interface
            </p>
            <h2
              id="gini-example-heading"
              className="fluid-h2 mt-2 font-bold text-charcoal"
            >
              Meet GINI
            </h2>
            <p className="mt-3 max-w-prose text-base leading-relaxed text-text-s">
              GINI runs on your own machine via{" "}
              <code className="font-mono text-sm text-charcoal">anna-1</code>{" "}
              with local memory and document search, and includes browser
              arithmetic and starter answers when disconnected.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link href="/gini" prefetch={false} className="btn-primary">
                Try it →
              </Link>
              <Link href="/lab#roadmap-heading" prefetch={false} className="btn-secondary">
                Capabilities status
              </Link>
            </div>
          </div>
          <GiniPreview />
        </div>
      </section>

      {/* ── PROOF SECTION (live/beta counts, GitHub, recent changelog) ─── */}
      <section
        aria-labelledby="proof-heading"
        className="border-t border-brdr bg-bg px-6 py-14 md:px-12 md:py-16"
      >
        <div className="mx-auto max-w-content">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.16em] text-text-s">
                03 · Release Proof &amp; Updates
              </p>
              <h2
                id="proof-heading"
                className="fluid-h2 mt-2 font-bold text-charcoal"
              >
                Open build log
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-3 font-mono text-xs text-text-s">
              <span>{counts.live} Live / New</span>
              <span aria-hidden>·</span>
              <span>{counts.beta} Beta</span>
              <span aria-hidden>·</span>
              <a
                href={REPO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-charcoal underline underline-offset-4 hover:text-accent"
              >
                GitHub Source ↗
              </a>
            </div>
          </div>

          <ul className="mt-8 grid gap-4 md:grid-cols-3">
            {recentUpdates.map((entry) => (
              <li
                key={entry.version}
                className="flex flex-col justify-between rounded-xl border border-brdr bg-card p-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 font-mono text-xs text-text-s">
                    <span>v{entry.version}</span>
                    <time dateTime={entry.date}>{entry.date}</time>
                  </div>
                  <h3 className="mt-2 text-base font-semibold text-charcoal">
                    {entry.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-text-s">
                    {entry.summary}
                  </p>
                </div>
              </li>
            ))}
          </ul>

          <div className="mt-6">
            <Link
              href="/changelog"
              prefetch={false}
              className="text-sm font-semibold text-charcoal underline underline-offset-4 hover:text-accent"
            >
              Read full changelog →
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </>
  );
}
