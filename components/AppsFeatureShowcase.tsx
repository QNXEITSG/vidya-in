"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { MotionConfig, motion } from "framer-motion";
import { ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";

const TACTILE_EASE = [0.22, 1, 0.36, 1] as const;

type AppShowcaseItem = {
  id: string;
  code: string;
  name: string;
  badge: string;
  isNew?: boolean;
  tagline: string;
  summary: string;
  href: string;
  accentClass: string;
  features: string[];
};

const APP_ITEMS: AppShowcaseItem[] = [
  {
    id: "type-in",
    code: "01",
    name: "TYPE.IN",
    badge: "New Launch",
    isNew: true,
    tagline: "Tactile Typewriter",
    summary:
      "Write poetry and notes on textured paper with spring-rail carriage motion and 2x JPG export.",
    href: "/type-in",
    accentClass: "bg-saffron",
    features: [
      "Live carriage rail & WebAudio bell",
      "Desk Lamp spotlight dark mode",
      "3 fonts, 4 paper tints & 4 inks",
      "Saved box & 2x JPG card export",
    ],
  },
  {
    id: "gini",
    code: "02",
    name: "GINI",
    badge: "Local AI",
    tagline: "Intelligence Interface",
    summary:
      "VIDYA's local-first assistant powered by Ollama anna-1, persistent memory, RAG docs, and exact math.",
    href: "/gini",
    accentClass: "bg-sage",
    features: [
      "Private local server & Ollama runtime",
      "Instant offline fast-path & RPN math",
      "Remember & recall user memory",
      "Local document context retrieval",
    ],
  },
  {
    id: "sangeet",
    code: "03",
    name: "Sangeet",
    badge: "Beta",
    tagline: "Audio Intelligence",
    summary:
      "Stream music seamlessly across VIDYA with Start a Jam listening rooms, queue, and live search.",
    href: "/sangeet",
    accentClass: "bg-sage",
    features: [
      "Start a Jam with 6-digit code (max 4)",
      "Host-controlled live timestamp sync",
      "Persistent cross-page mini-player",
      "Smart autoplay track queue",
    ],
  },
  {
    id: "bio-forge",
    code: "04",
    name: "BIO FORGE",
    badge: "Beta",
    tagline: "Biology & Life",
    summary:
      "Analyze DNA, RNA, and protein sequences on-device alongside a learning-only biology Q&A box.",
    href: "/bio-forge",
    accentClass: "bg-teal",
    features: [
      "Base counts & GC content metrics",
      "Reverse complement & transcription",
      "Codon-to-protein translation",
      "Learning-only biology Q&A box",
    ],
  },
  {
    id: "planner",
    code: "05",
    name: "PLANNER",
    badge: "Beta",
    tagline: "Strategic Planning",
    summary:
      "Turn a goal, deadline, and daily hours into ordered milestones with offline fallback.",
    href: "/planner",
    accentClass: "bg-peach",
    features: [
      "Structured milestone breakdown",
      "Task hour & dependency ordering",
      "Automatic offline plan fallback",
      "Checkable & Markdown-exportable",
    ],
  },
  {
    id: "calculator",
    code: "06",
    name: "CALCULATOR",
    badge: "Beta",
    tagline: "Math Reasoning",
    summary:
      "Solve arithmetic, algebra, derivatives, and integrals step by step — or snap via camera OCR.",
    href: "/calculator",
    accentClass: "bg-sand",
    features: [
      "Symbolic algebra & calculus engine",
      "Auditable step-by-step derivations",
      "Camera capture, crop & OCR math",
      "Remembers your last solved answer",
    ],
  },
  {
    id: "space",
    code: "07",
    name: "VIDYA × SPACE",
    badge: "Live",
    tagline: "Interactive Cosmos",
    summary:
      "Explore interactive cosmic scenes — solar system orbits, black holes, galaxies, and rockets.",
    href: "/space",
    accentClass: "bg-teal",
    features: [
      "Interactive Solar System canvas",
      "Black Holes & Galaxies scenes",
      "Animated Rocket launch explorer",
      "Clickable real astronomical facts",
    ],
  },
];

export default function AppsFeatureShowcase() {
  const railRef = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const [inView, setInView] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef<{ x: number; scrollLeft: number } | null>(null);
  const programmaticUntilRef = useRef<number>(0);
  const scrollRafRef = useRef<number | null>(null);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          io.disconnect();
        }
      },
      { threshold: 0.06 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      if (scrollRafRef.current !== null) {
        cancelAnimationFrame(scrollRafRef.current);
      }
    };
  }, []);

  const scrollToCard = (index: number) => {
    const rail = railRef.current;
    if (!rail) return;
    const clamped = Math.max(0, Math.min(APP_ITEMS.length - 1, index));
    programmaticUntilRef.current = Date.now() + 900;
    setActiveIndex(clamped);
    const card = rail.children[clamped] as HTMLElement | undefined;
    if (card) {
      rail.scrollTo({
        left: card.offsetLeft,
        behavior: "smooth",
      });
    }
  };

  const handleScrollSync = () => {
    if (Date.now() < programmaticUntilRef.current) return;
    if (scrollRafRef.current !== null) return;
    scrollRafRef.current = requestAnimationFrame(() => {
      scrollRafRef.current = null;
      if (Date.now() < programmaticUntilRef.current) return;
      const rail = railRef.current;
      if (!rail) return;
      const children = Array.from(rail.children) as HTMLElement[];
      if (children.length === 0) return;
      const currentLeft = rail.scrollLeft;
      let bestIdx = 0;
      let bestDist = Infinity;
      children.forEach((child, idx) => {
        const dist = Math.abs(child.offsetLeft - currentLeft);
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = idx;
        }
      });
      setActiveIndex((prev) => (prev === bestIdx ? prev : bestIdx));
    });
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch") return;
    if ((e.target as HTMLElement).closest("a, button")) return;
    const rail = railRef.current;
    if (!rail) return;
    programmaticUntilRef.current = 0;
    setIsDragging(true);
    dragStartRef.current = { x: e.clientX, scrollLeft: rail.scrollLeft };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // pointer capture unsupported
    }
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !dragStartRef.current || !railRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    railRef.current.scrollLeft = dragStartRef.current.scrollLeft - dx;
  };

  const stopDragging = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    setIsDragging(false);
    dragStartRef.current = null;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignore release errors
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <section
        ref={sectionRef}
        aria-label="VIDYA Website Apps & Features"
        className="border-t border-brdr bg-bg px-6 py-20 md:px-12 md:py-24"
      >
        <div className="mx-auto max-w-content">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-text-s">
                03 · Suite &amp; Capabilities
              </p>
              <h2 className="mt-2 text-3xl font-bold tracking-[-0.02em] text-charcoal md:text-4xl">
                Seven instruments. One workspace.
              </h2>
              <p className="mt-3 max-w-prose text-[15px] leading-relaxed text-text-s">
                Slide across every application running on VIDYA — from TYPE.IN
                and GINI to Sangeet, BIO FORGE, PLANNER, CALCULATOR, and SPACE.
              </p>
            </div>

            <div className="flex items-center gap-2 self-start md:self-auto">
              <button
                type="button"
                onClick={() => scrollToCard(activeIndex - 1)}
                disabled={activeIndex === 0}
                aria-label="Slide to previous app"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-brdr bg-card text-charcoal transition-colors duration-150 hover:border-text-s hover:bg-cream active:scale-95 disabled:cursor-not-allowed disabled:opacity-35"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                onClick={() => scrollToCard(activeIndex + 1)}
                disabled={activeIndex === APP_ITEMS.length - 1}
                aria-label="Slide to next app"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-brdr bg-card text-charcoal transition-colors duration-150 hover:border-text-s hover:bg-cream active:scale-95 disabled:cursor-not-allowed disabled:opacity-35"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>

          {/* Minimal jump index */}
          <div className="no-scrollbar mt-7 flex gap-1.5 overflow-x-auto pb-1">
            {APP_ITEMS.map((item, idx) => {
              const active = activeIndex === idx;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => scrollToCard(idx)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] font-medium transition-colors duration-150 ${
                    active
                      ? "border-charcoal bg-charcoal text-bg"
                      : "border-brdr bg-card text-text-s hover:border-text-s hover:text-charcoal"
                  }`}
                >
                  <span className="font-mono text-[10px] opacity-75">
                    {item.code}
                  </span>
                  <span>{item.name}</span>
                  {item.isNew && (
                    <span className="h-1.5 w-1.5 rounded-full bg-saffron" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Horizontal sliding rail with soft edge fades and uniform card heights */}
          <div className="relative mt-6">
            <div
              aria-hidden
              className="pointer-events-none absolute inset-y-0 left-0 z-10 hidden w-6 bg-gradient-to-r from-bg to-transparent md:block"
            />
            <div
              aria-hidden
              className="pointer-events-none absolute inset-y-0 right-0 z-10 hidden w-8 bg-gradient-to-l from-bg to-transparent md:block"
            />

            <div
              ref={railRef}
              onScroll={handleScrollSync}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={stopDragging}
              onPointerCancel={stopDragging}
              className={`no-scrollbar relative flex items-stretch gap-4 overflow-x-auto px-0.5 pb-4 pt-2 ${
                isDragging
                  ? "cursor-grabbing select-none"
                  : "cursor-grab snap-x snap-proximity"
              }`}
            >
              {APP_ITEMS.map((app, index) => (
                <motion.article
                  key={app.id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={
                    inView
                      ? { opacity: 1, y: 0 }
                      : { opacity: 0, y: 16 }
                  }
                  transition={{
                    duration: 0.36,
                    delay: inView ? Math.min(index, 4) * 0.05 : 0,
                    ease: TACTILE_EASE,
                  }}
                  onFocus={() => setActiveIndex(index)}
                  className="group flex w-[290px] shrink-0 snap-start flex-col overflow-hidden rounded-xl border border-brdr bg-card transition-all duration-200 hover:-translate-y-1 hover:border-text-s sm:w-[328px]"
                >
                  {/* Minimal 2px top accent */}
                  <div className={`h-[2px] w-full ${app.accentClass}`} />

                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] tracking-[0.14em] text-text-s">
                        {app.code} · {app.tagline}
                      </span>
                      <span
                        className={`shrink-0 rounded-full border px-2 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-[0.1em] ${
                          app.isNew
                            ? "border-saffron bg-hl-sand text-charcoal"
                            : "border-brdr text-text-s"
                        }`}
                      >
                        {app.badge}
                      </span>
                    </div>

                    <h3 className="mt-3 text-lg font-bold tracking-[-0.01em] text-charcoal">
                      {app.name}
                    </h3>

                    <p className="mt-1.5 min-h-[60px] text-[13px] leading-relaxed text-text-s">
                      {app.summary}
                    </p>

                    <ul className="mt-4 divide-y divide-brdr border-y border-brdr">
                      {app.features.map((feat) => (
                        <li
                          key={feat}
                          className="flex items-center gap-2.5 py-2 text-[12px] text-charcoal"
                        >
                          <span
                            aria-hidden
                            className="font-mono text-[10px] text-text-s"
                          >
                            —
                          </span>
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="mt-auto pt-5">
                      <Link
                        href={app.href}
                        className="inline-flex h-9 w-full items-center justify-between rounded-full border border-brdr bg-cream px-4 text-[12px] font-semibold text-charcoal transition-colors duration-150 hover:border-charcoal hover:bg-charcoal hover:text-bg"
                      >
                        <span>Open {app.name}</span>
                        <ArrowUpRight size={14} />
                      </Link>
                    </div>
                  </div>
                </motion.article>
              ))}
            </div>
          </div>
        </div>
      </section>
    </MotionConfig>
  );
}
