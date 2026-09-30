"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Starfield from "./Starfield";
import SolarSystem from "./SolarSystem";
import BlackHoles from "./BlackHoles";
import Galaxies from "./Galaxies";
import RocketScene from "./RocketScene";
import { INFO, type InfoEntry } from "./data";
import styles from "./Cosmos.module.css";

/**
 * VIDYA × SPACE — an interactive cosmos experience.
 * Replaces the previous project-card listing entirely.
 */
export default function Cosmos() {
  const [selected, setSelected] = useState<InfoEntry | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);

  const handleSelect = useCallback((key: string) => {
    const entry = INFO[key];
    if (!entry) return;
    openerRef.current = document.activeElement as HTMLElement | null;
    setSelected(entry);
  }, []);

  const close = useCallback(() => setSelected(null), []);

  // Esc closes; focus moves into the dialog and back to the trigger on close
  useEffect(() => {
    if (!selected) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      openerRef.current?.focus();
    };
  }, [selected, close]);

  return (
    <div className={styles.page}>
      <Starfield />

      <section className={styles.section}>
        <h1 className={styles.heroTitle}>EXPLORE THE COSMOS</h1>
        <p className={styles.heroSub}>
          A journey through planets, black holes, and galaxies — click anything
          that moves.
        </p>
        <div className={styles.scrollHint}>↓ scroll to begin ↓</div>
      </section>

      <section className={styles.section}>
        <Header
          title={<>The <span className={styles.accentBlue}>Solar System</span></>}
          sub="Each planet orbits independently — click one to learn more."
        />
        <SolarSystem onSelect={handleSelect} />
      </section>

      <section className={styles.section}>
        <Header
          title={<>Black <span className={styles.accentPurple}>Holes</span></>}
          sub="Where gravity bends light itself. Click to explore each one."
        />
        <BlackHoles onSelect={handleSelect} />
      </section>

      <section className={styles.section}>
        <Header
          title={<><span className={styles.accentGold}>Galaxies</span> Beyond</>}
          sub="Spiral arms drifting through deep time and space."
        />
        <Galaxies onSelect={handleSelect} />
      </section>

      <section className={styles.section}>
        <Header
          title={<>Reaching <span className={styles.accentBlue}>Beyond</span></>}
          sub="Humanity's machines, leaving the only home we've known."
        />
        <RocketScene />
      </section>

      <section className={styles.section}>
        <CTA />
      </section>

      <p className={styles.credit}>built with curiosity, for the stars ✦</p>

      {/* Info modal */}
      <div
        className={`${styles.overlay} ${selected ? styles.active : ""}`}
        onClick={(e) => {
          if (e.target === e.currentTarget) close();
        }}
      >
        {selected && (
          <div
            className={styles.infoCard}
            role="dialog"
            aria-modal="true"
            aria-label={selected.name}
          >
            <button
              ref={closeRef}
              className={styles.closeBtn}
              onClick={close}
              aria-label="Close details"
            >
              ✕
            </button>
            <h3>{selected.name}</h3>
            <div className={styles.typeTag}>{selected.type}</div>
            {selected.stats.map(([k, v]) => (
              <div className={styles.statRow} key={k}>
                <span>{k}</span>
                <span>{v}</span>
              </div>
            ))}
            <div className={styles.funFact}>✦ {selected.fact}</div>
          </div>
        )}
      </div>
    </div>
  );
}

/** Section header with scroll-reveal. */
function Header({ title, sub }: { title: React.ReactNode; sub: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setShown(true);
          io.disconnect();
        }
      },
      { threshold: 0.2 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className={`${styles.sectionHeader} ${shown ? styles.visible : ""}`}>
      <h2>{title}</h2>
      <p>{sub}</p>
    </div>
  );
}

/** Final call-to-action with scroll-reveal. */
function CTA() {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setShown(true);
          io.disconnect();
        }
      },
      { threshold: 0.3 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref}>
      <h2 className={`${styles.ctaTitle} ${shown ? styles.visible : ""}`}>
        The Universe is Vast.<br />Go Explore It.
      </h2>
      <p className={`${styles.ctaSub} ${shown ? styles.visible : ""}`}>
        This is just a glimpse — the real cosmos is infinitely larger.
      </p>
    </div>
  );
}
