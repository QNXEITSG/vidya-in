import type { Metadata } from "next";
import Link from "next/link";
import Footer from "@/components/Footer";
import { buildPageMetadata } from "@/lib/metadata";

export const metadata: Metadata = {
  ...buildPageMetadata({
    title: "500 — Unexpected Error | VIDYA",
    description: "An unexpected server or runtime error occurred on VIDYA.",
    path: "/500",
    ogImage: "/og/home.png",
    ogAlt: "VIDYA error recovery page",
  }),
  robots: { index: false, follow: false },
};

export default function ServerErrorPage() {
  return (
    <>
      <section className="flex min-h-[75vh] flex-col justify-center px-6 py-20 md:px-12">
        <div className="mx-auto w-full max-w-prose">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-saffron">
            500 · Unexpected Error
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-charcoal md:text-4xl">
            Something went wrong on our side.
          </h1>
          <p className="mt-4 leading-relaxed text-text-s">
            VIDYA hit an unexpected server error. Wait a moment and try again, or
            return home and open any local tool directly.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/" className="btn-primary">
              Back to Home →
            </Link>
            <Link href="/contact" className="btn-secondary">
              Report an issue
            </Link>
          </div>
        </div>
      </section>
      <Footer />
    </>
  );
}
