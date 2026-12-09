import Link from "next/link";
import Footer from "@/components/Footer";
import { PROJECTS } from "@/lib/projects";

export default function NotFound() {
  return (
    <>
      <section className="flex min-h-[75vh] flex-col justify-center px-6 py-20 md:px-12">
        <div className="mx-auto w-full max-w-prose">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-saffron">
            404 · Not Found
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-charcoal md:text-4xl">
            That page does not exist.
          </h1>
          <p className="mt-4 leading-relaxed text-text-s">
            The link you followed may have moved or been mistyped. Return home
            or jump straight into any VIDYA instrument below.
          </p>

          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/" className="btn-primary">
              Back to Home →
            </Link>
            <Link href="/gini" className="btn-secondary">
              Open GINI
            </Link>
            <Link href="/space" className="btn-secondary">
              VIDYA × SPACE
            </Link>
            <Link href="/lab" className="btn-secondary">
              VIDYA Lab
            </Link>
          </div>

          <div className="mt-10 border-t border-brdr pt-7">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-text-s">
              Apps
            </p>
            <ul className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {PROJECTS.map((p) => (
                <li key={p.slug}>
                  <Link
                    href={p.appUrl ?? `/projects/${p.slug}`}
                    className="flex items-center justify-between rounded-xl border border-brdr bg-card px-4 py-3 text-[13px] font-semibold text-charcoal transition-colors hover:border-text-s hover:bg-cream"
                  >
                    <span>{p.name}</span>
                    <span className="font-mono text-[11px] text-text-s">→</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
      <Footer />
    </>
  );
}
