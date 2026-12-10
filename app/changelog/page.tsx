import fs from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import Link from "next/link";
import Footer from "@/components/Footer";
import JsonLd from "@/components/JsonLd";
import { CHANGELOG_ENTRIES } from "@/data/changelog";
import { buildBreadcrumbJsonLd } from "@/lib/jsonld";
import { buildPageMetadata } from "@/lib/metadata";

export const metadata: Metadata = buildPageMetadata({
  title: "Changelog — VIDYA Releases",
  description:
    "Release history and production updates across VIDYA apps, GINI, TYPE.IN, Sangeet, BIO FORGE, PLANNER, CALCULATOR, and VIDYA × SPACE.",
  path: "/changelog",
  ogImage: "/og/home.png",
  ogAlt: "VIDYA release changelog",
});

function readChangelogMarkdown(): string | null {
  try {
    const filePath = path.join(process.cwd(), "CHANGELOG.md");
    return fs.readFileSync(filePath, "utf8");
  } catch {
    return null;
  }
}

export default function ChangelogPage() {
  const rawMd = readChangelogMarkdown();

  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Changelog", path: "/changelog" },
        ])}
      />
      <section className="px-6 pb-16 pt-20 md:px-12 md:py-20">
        <div className="mx-auto max-w-prose">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-text-s">
            VIDYA Releases · CHANGELOG.md
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-charcoal md:text-4xl">
            Changelog
          </h1>
          <p className="mt-4 leading-relaxed text-text-s">
            Release milestones shipped across the VIDYA suite, rendered directly
            from <code className="font-mono text-[13px] text-charcoal">CHANGELOG.md</code>.
          </p>

          <div className="mt-10 space-y-4">
            {CHANGELOG_ENTRIES.map((item) => (
              <article
                key={`${item.version}-${item.date}`}
                className="rounded-xl border border-brdr bg-card p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-sage-dk">
                    {item.version}
                  </span>
                  <time
                    dateTime={item.date}
                    className="font-mono text-[11px] text-text-s"
                  >
                    {item.date}
                  </time>
                </div>
                <h2 className="mt-1.5 text-lg font-semibold text-charcoal">
                  {item.title}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-text-s">
                  {item.summary}
                </p>
              </article>
            ))}
          </div>

          {rawMd && (
            <section
              aria-label="Full Markdown changelog"
              className="mt-10 rounded-xl border border-brdr bg-card p-5"
            >
              <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-charcoal">
                Full CHANGELOG.md source
              </h2>
              <pre className="mt-3 overflow-x-auto whitespace-pre-wrap font-mono text-xs leading-relaxed text-text-s">
                {rawMd}
              </pre>
            </section>
          )}

          <div className="mt-10 border-t border-brdr pt-8">
            <Link href="/" className="btn-secondary">
              ← Back to Home
            </Link>
          </div>
        </div>
      </section>
      <Footer />
    </>
  );
}
