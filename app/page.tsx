import Link from "next/link";
import Footer from "@/components/Footer";
import BrainModule from "@/components/BrainModule";
import ProjectCard from "@/components/ProjectCard";
import GiniPreview from "@/components/GiniPreview";
import Reveal from "@/components/Reveal";
import { PROJECTS } from "@/lib/projects";
import { CAPABILITIES } from "@/lib/capabilities";

export default function Home() {
  return (
    <>
      {/* ── HERO ──────────────────────────────────────────────── */}
      <section className="relative flex min-h-[90vh] flex-col justify-center overflow-hidden px-6 md:min-h-screen md:px-12 lg:px-20">
        {/* Soft ambient color blobs (sage, peach, teal) */}
        <div
          aria-hidden
          className="animate-drift pointer-events-none absolute -right-24 top-10 h-96 w-96 rounded-full bg-sage-lt opacity-40 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -left-20 bottom-24 h-72 w-72 rounded-full bg-peach opacity-25 blur-3xl"
        />
        <div
          aria-hidden
          className="animate-drift pointer-events-none absolute bottom-0 right-1/3 h-64 w-64 rounded-full bg-teal opacity-20 blur-3xl"
        />

        <div className="stagger relative mx-auto w-full max-w-content">
          <h1 className="text-[clamp(40px,8vw,80px)] font-bold leading-[1.05] tracking-[0.02em] text-charcoal">
            VIDYA
          </h1>
          {/* Saffron accent — the one Indian cue, hero only */}
          <div aria-hidden className="mt-3 h-[3px] w-16 bg-saffron" />
          <p className="mt-6 text-lg text-sage md:text-xl">
            Built in India. Built to last.
          </p>
          <p className="mt-3 max-w-[560px] text-base text-text-s md:text-lg">
            Everything begins with knowledge.
          </p>
          <div className="mt-8 flex flex-wrap items-end gap-x-6 gap-y-4">
            <div className="flex flex-col gap-2">
              <span className="text-xs font-semibold uppercase tracking-[0.18em] text-sage">
                Meet Our Assistant
              </span>
              <Link href="/gini" className="btn-primary">
                Open GINI →
              </Link>
            </div>
            <a href="#about" className="btn-ghost">
              Explore VIDYA
            </a>
          </div>
        </div>

        <div className="animate-hint absolute bottom-6 left-6 hidden text-xs text-text-s md:left-12 md:block">
          scroll to explore ↓
        </div>
      </section>

      {/* ── ABOUT VIDYA ───────────────────────────────────────── */}
      <section id="about" className="px-6 py-24 md:px-12">
        <Reveal className="mx-auto max-w-content">
          <div className="grid gap-10 md:grid-cols-2">
            <h2 className="text-3xl font-bold leading-tight text-charcoal md:text-4xl">
              Everything begins with knowledge.
            </h2>
            <p className="leading-relaxed text-text-s">
              VIDYA is an Indian technology company building independent
              intelligence, from an AI assistant and a mobile OS to apps,
              research, and cloud infrastructure. Made in India, made
              affordable, made to last.
            </p>
          </div>
          <p className="mt-14 text-xs font-semibold uppercase tracking-[0.18em] text-sage">
            How VIDYA thinks
          </p>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {CAPABILITIES.map((m) => (
              <BrainModule
                key={m.label}
                label={m.label}
                description={m.description}
              />
            ))}
          </div>
        </Reveal>
      </section>

      {/* ── GINI SHOWCASE ─────────────────────────────────────── */}
      <section className="bg-cream px-6 py-24 md:px-12">
        <Reveal className="mx-auto grid max-w-content items-center gap-12 md:grid-cols-2">
          <div>
            <h2 className="text-3xl font-bold leading-tight text-charcoal md:text-4xl">
              Meet GINI — VIDYA&apos;s Intelligence Interface
            </h2>
            <p className="mt-4 max-w-prose leading-relaxed text-text-s">
              GINI is how you talk to VIDYA. Ask a question and the cognitive
              architecture goes to work — understanding, reasoning, verifying —
              then answers with the steps it took. No accounts, no setup: open
              it and start exploring.
            </p>
            <Link href="/gini" className="btn-primary mt-8 inline-flex">
              Open GINI
            </Link>
          </div>
          <GiniPreview />
        </Reveal>
      </section>

      {/* ── PROJECTS PREVIEW ──────────────────────────────────── */}
      <section className="px-6 py-24 md:px-12">
        <Reveal className="mx-auto max-w-content">
          <h2 className="text-3xl font-bold text-charcoal md:text-4xl">
            Our Projects
          </h2>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {PROJECTS.map((p) => (
              <ProjectCard key={p.slug} project={p} />
            ))}
          </div>
          <div className="mt-12 text-center">
            <Link href="/space" className="btn-secondary inline-flex">
              Explore all projects →
            </Link>
          </div>
        </Reveal>
      </section>

      <Footer />
    </>
  );
}
