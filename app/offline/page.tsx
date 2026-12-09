import type { Metadata } from "next";
import Link from "next/link";
import Footer from "@/components/Footer";
import { APPS } from "@/data/apps";
import { buildPageMetadata } from "@/lib/metadata";

export const metadata: Metadata = {
  ...buildPageMetadata({
    title: "Offline — Local Tools Ready | VIDYA",
    description:
      "You are offline. Local VIDYA tools including TYPE.IN, CALCULATOR, BIO FORGE, and PLANNER continue working on your device.",
    path: "/offline",
    ogImage: "/og/home.png",
    ogAlt: "VIDYA offline mode page",
  }),
  robots: { index: false, follow: true },
};

export default function OfflinePage() {
  const offlineApps = APPS.filter((a) =>
    ["type-in", "calculator", "bio-forge", "planner"].includes(a.slug),
  );

  return (
    <>
      <section className="flex min-h-[75vh] flex-col justify-center px-6 py-20 md:px-12">
        <div className="mx-auto w-full max-w-prose">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-saffron">
            Offline Mode
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-charcoal md:text-4xl">
            You are offline right now.
          </h1>
          <p className="mt-4 leading-relaxed text-text-s">
            Live network requests (such as Sangeet search and connected GINI server inference)
            need an internet or local-server connection. On-device instruments below keep
            working without a network:
          </p>

          <ul className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {offlineApps.map((app) => (
              <li key={app.slug}>
                <Link
                  href={app.href}
                  className="flex items-center justify-between rounded-xl border border-brdr bg-card px-4 py-3.5 text-sm font-semibold text-charcoal transition-colors hover:border-sage hover:bg-cream"
                >
                  <span>{app.name}</span>
                  <span className="font-mono text-xs text-text-s">Local →</span>
                </Link>
              </li>
            ))}
          </ul>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/" className="btn-primary">
              Try Home again
            </Link>
            <Link href="/lab" className="btn-secondary">
              Read VIDYA Lab
            </Link>
          </div>
        </div>
      </section>
      <Footer />
    </>
  );
}
