"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { MotionConfig, motion } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  Type,
  Music,
  Dna,
  Compass,
  Calculator,
  Sparkles,
  Rocket,
  Check,
} from "lucide-react";

const TACTILE_EASE = [0.22, 1, 0.36, 1] as const;

type AppShowcaseItem = {
  id: string;
  name: string;
  badge: string;
  isNew?: boolean;
  tagline: string;
  summary: string;
  href: string;
  headerClass: string;
  icon: typeof Type;
  features: string[];
};

const APP_ITEMS: AppShowcaseItem[] = [
  {
    id: "type-in",
    name: "TYPE.IN",
    badge: "NEW LAUNCH",
    isNew: true,
    tagline: "Tactile Typewriter",
    summary:
      "Write poetry and notes on textured paper with spring-rail carriage motion and card export.",
    href: "/type-in",
    headerClass: "bg-hl-lavender",
    icon: Type,
    features: [
      "Live carriage rail & WebAudio bell",
      "Desk Lamp spotlight dark mode",
      "3 fonts, 4 paper tints & 4 inks",
      "Saved box & 2x JPG card export",
    ],
  },
  {
    id: "gini",
    name: "GINI",
    badge: "LIVE",
    tagline: "Intelligence Interface",
    summary:
      "VIDYA's conversational assistant — fast answers with clear reasoning steps and zero setup.",
    href: "/gini",
    headerClass: "bg-hl-sage",
    icon: Sparkles,
    features: [
      "Zero-account instant chat",
      "Visible reasoning & verification steps",
      "Clean distraction-free canvas",
      "Server-secured model forwarding",
    ],
  },
  {
    id: "sangeet",
    name: "Sangeet",
    badge: "BETA",
    tagline: "Audio Intelligence",
    summary:
      "Stream music seamlessly across VIDYA with Start a Jam listening rooms, queue, and live search.",
    href: "/sangeet",
    headerClass: "bg-hl-sage",
    icon: Music,
    features: [
      "Start a Jam with 6-digit code (max 4)",
      "Live home feed & music search",
      "Persistent cross-page mini-player",
      "Smart autoplay track queue",
    ],
  },
  {
    id: "bio-forge",
    name: "BIO FORGE",
    badge: "BETA",
    tagline: "Biology & Life",
    summary:
      "Analyze DNA, RNA, and protein sequences instantly alongside a learning-only biology tutor.",
    href: "/bio-forge",
    headerClass: "bg-hl-teal",
    icon: Dna,
    features: [
      "Base counts & GC content metrics",
      "Reverse complement & transcription",
      "Codon-to-protein translation",
      "Learning-only biology Q&A box",
    ],
  },
  {
    id: "planner",
    name: "PLANNER",
    badge: "BETA",
    tagline: "Strategic Planning",
    summary:
      "Turn a goal, deadline, and daily hours into ordered milestones with offline fallback.",
    href: "/planner",
    headerClass: "bg-hl-peach",
    icon: Compass,
    features: [
      "AI-structured milestone breakdown",
      "Task hour & dependency ordering",
      "Automatic offline plan fallback",
      "Checkable & browser-saved plans",
    ],
  },
  {
    id: "calculator",
    name: "CALCULATOR",
    badge: "BETA",
    tagline: "Math Reasoning",
    summary:
      "Solve arithmetic, algebra, derivatives, and integrals step by step — or snap via camera OCR.",
    href: "/calculator",
    headerClass: "bg-hl-sand",
    icon: Calculator,
    features: [
      "Symbolic algebra & calculus engine",
      "Auditable step-by-step derivations",
      "Camera capture, crop & OCR math",
      "Remembers your last solved answer",
    ],
  },
  {
    id: "space",
    name: "VIDYA × SPACE",
    badge: "LIVE",
    tagline: "Interactive Cosmos",
    summary:
      "Explore interactive cosmic scenes — solar system orbits, black holes, galaxies, and rockets.",
    href: "/space",
    headerClass: "bg-hl-teal",
    icon: Rocket,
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
  const [hoveredCard, setHoveredCard] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef<{ x: number; scrollLeft: number } | null>(null);
  const programmaticUntilRef = useRef<number>(0);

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
      { threshold: 0.12 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const scrollToCard = (index: number) => {
    const rail = railRef.current;
    if (!rail) return;
    const clamped = Math.max(0, Math.min(APP_ITEMS.length - 1, index));
    programmaticUntilRef.current = Date.now() + 550;
    setActiveIndex(clamped);
    const card = rail.children[clamped] as HTMLElement | undefined;
    if (card) {
      rail.scrollTo({
        left: card.offsetLeft - rail.offsetLeft,
        behavior: "smooth",
      });
    }
  };

  const handleScrollSync = () => {
    if (Date.now() < programmaticUntilRef.current) return;
    const rail = railRef.current;
    if (!rail) return;
    const children = Array.from(rail.children) as HTMLElement[];
    if (children.length === 0) return;
    if (rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 4) {
      setActiveIndex(children.length - 1);
      return;
    }
    const currentLeft = rail.scrollLeft + rail.offsetLeft;
    let bestIdx = 0;
    let bestDist = Infinity;
    children.forEach((child, idx) => {
      const dist = Math.abs(child.offsetLeft - currentLeft);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = idx;
      }
    });
    setActiveIndex(bestIdx);
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("a, button")) return;
    const rail = railRef.current;
    if (!rail) return;
    setIsDragging(true);
    dragStartRef.current = { x: e.clientX, scrollLeft: rail.scrollLeft };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !dragStartRef.current || !railRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    railRef.current.scrollLeft = dragStartRef.current.scrollLeft - dx;
  };

  const stopDragging = () => {
    setIsDragging(false);
    dragStartRef.current = null;
  };

  return (
    <MotionConfig reducedMotion="user">
    <section
      ref={sectionRef}
      aria-label="VIDYA Website Apps & Features"
      className="bg-bg px-6 py-24 md:px-12"
    >
      <div className="mx-auto max-w-content">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-sage">
              Website Apps &amp; Capabilities
            </p>
            <h2 className="mt-2 text-3xl font-bold leading-tight text-charcoal md:text-4xl">
              Every VIDYA app, built to open and use.
            </h2>
            <p className="mt-3 max-w-prose text-sm leading-relaxed text-text-s md:text-base">
              Slide across all seven apps live on VIDYA — from the newly
              launched TYPE.IN typewriter studio to GINI, Sangeet, BIO FORGE,
              PLANNER, CALCULATOR, and SPACE.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start md:self-auto">
            <button
              type="button"
              onClick={() => scrollToCard(activeIndex - 1)}
              disabled={activeIndex === 0}
              aria-label="Slide to previous app"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-brdr bg-card text-charcoal transition-all duration-150 hover:bg-surf2 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              onClick={() => scrollToCard(activeIndex + 1)}
              disabled={activeIndex === APP_ITEMS.length - 1}
              aria-label="Slide to next app"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-brdr bg-card text-charcoal transition-all duration-150 hover:bg-surf2 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>

        {/* Quick horizontal jump pills */}
        <div className="no-scrollbar mt-7 flex gap-2 overflow-x-auto pb-1">
          {APP_ITEMS.map((item, idx) => {
            const active = activeIndex === idx;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => scrollToCard(idx)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 ${
                  active
                    ? "border-sage bg-sage text-white shadow-sm"
                    : "border-brdr bg-card text-text-s hover:border-sage/50 hover:text-charcoal"
                }`}
              >
                <span>{item.name}</span>
                {item.isNew && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.06em] ${
                      active
                        ? "bg-white/20 text-white"
                        : "bg-saffron/15 text-saffron"
                    }`}
                  >
                    New
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Horizontal sliding boxes — pop up smoothly one by one on scroll */}
        <div
          ref={railRef}
          onScroll={handleScrollSync}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={stopDragging}
          onPointerLeave={stopDragging}
          className={`no-scrollbar mt-6 flex snap-x snap-mandatory gap-5 overflow-x-auto pb-4 pt-2 ${
            isDragging ? "cursor-grabbing select-none" : "cursor-grab"
          }`}
        >
          {APP_ITEMS.map((app, index) => {
            const Icon = app.icon;
            const isHovered = hoveredCard === app.id;
            return (
              <motion.article
                key={app.id}
                initial={{ opacity: 0, y: 32, scale: 0.94 }}
                animate={
                  inView
                    ? { opacity: 1, y: 0, scale: 1 }
                    : { opacity: 0, y: 32, scale: 0.94 }
                }
                transition={{
                  duration: 0.5,
                  delay: inView ? index * 0.09 : 0,
                  ease: TACTILE_EASE,
                }}
                whileHover={{ y: -6, scale: 1.012 }}
                onMouseEnter={() => setHoveredCard(app.id)}
                onMouseLeave={() => setHoveredCard(null)}
                onFocus={() => setActiveIndex(index)}
                className="flex w-[290px] shrink-0 snap-start flex-col overflow-hidden rounded-2xl border border-brdr bg-card shadow-[0_4px_14px_rgba(0,0,0,0.06)] transition-shadow duration-300 hover:shadow-[0_14px_30px_rgba(0,0,0,0.11)] sm:w-[325px]"
              >
                {/* Pastel Header */}
                <div
                  className={`relative flex h-24 items-end justify-between p-4 ${app.headerClass}`}
                >
                  <span
                    className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] ${
                      app.isNew
                        ? "bg-saffron text-white shadow-sm"
                        : "bg-cream text-charcoal"
                    }`}
                  >
                    {app.badge}
                  </span>
                  <motion.div
                    animate={isHovered ? { rotate: -6, scale: 1.08 } : { rotate: 0, scale: 1 }}
                    transition={{ duration: 0.25, ease: TACTILE_EASE }}
                    className="flex h-10 w-10 items-center justify-center rounded-xl bg-cream/90 text-charcoal shadow-sm"
                  >
                    <Icon size={18} />
                  </motion.div>
                </div>

                {/* Body & Feature List */}
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-lg font-bold text-charcoal">
                      {app.name}
                    </h3>
                    <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-sage">
                      {app.tagline}
                    </span>
                  </div>

                  <p className="mt-2 text-[13px] leading-relaxed text-text-s">
                    {app.summary}
                  </p>

                  <ul className="mt-4 space-y-2 border-t border-brdr pt-4">
                    {app.features.map((feat, fIdx) => (
                      <motion.li
                        key={feat}
                        initial={{ opacity: 0, x: -8 }}
                        animate={
                          inView
                            ? { opacity: 1, x: 0 }
                            : { opacity: 0, x: -8 }
                        }
                        transition={{
                          duration: 0.35,
                          delay: inView ? index * 0.09 + 0.15 + fIdx * 0.05 : 0,
                          ease: TACTILE_EASE,
                        }}
                        className="flex items-start gap-2 text-[13px] text-charcoal"
                      >
                        <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-sage-lt text-charcoal">
                          <Check size={10} strokeWidth={2.5} />
                        </span>
                        <span>{feat}</span>
                      </motion.li>
                    ))}
                  </ul>

                  <div className="mt-auto pt-5">
                    <Link
                      href={app.href}
                      className="inline-flex h-10 w-full items-center justify-center rounded-full bg-sage text-sm font-semibold text-white transition-colors duration-150 hover:bg-sage-dk"
                    >
                      Open {app.name} →
                    </Link>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
    </MotionConfig>
  );
}
