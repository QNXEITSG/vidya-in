"use client";

import dynamic from "next/dynamic";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowDown } from "lucide-react";
import { useTheme } from "@/context/ThemeContext";
import SpaceHud from "./SpaceHud";
import SpaceMiniMap from "./SpaceMiniMap";
import PlanetToolsOverlay from "./PlanetToolsOverlay";
import BlackHolesOverlay from "./BlackHolesOverlay";
import GalaxiesOverlay from "./GalaxiesOverlay";
import MissionsOverlay from "./MissionsOverlay";
import FinaleOverlay from "./FinaleOverlay";
import type { ProbeTelemetry } from "./BlackHoles3D";
import { spaceAudio } from "./audio";
import { loadDiscoveries, saveDiscovery } from "./badges";
import type {
  BlackHoleSpec,
  GalaxySpec,
  MissionSpec,
  PlanetSpec,
} from "./data";
import { detectQualityTier, type QualityTier } from "./deviceTier";
import {
  JOURNEY_SECTIONS,
  formatTelemetryDistance,
  type JourneySectionId,
} from "./sections";
import styles from "./Cosmos.module.css";

const LazySpaceCanvas = dynamic(() => import("./SpaceCanvas"), {
  ssr: false,
  loading: () => null,
});

gsap.registerPlugin(ScrollTrigger);

/**
 * VIDYA × SPACE — Interactive WebGL + GSAP ScrollTrigger cosmic voyage
 * spanning all 6 stages: Hero -> Solar System -> Black Holes -> Galaxies ->
 * Missions & Scale -> Cosmic Web Finale & Quiz.
 */
export default function Cosmos() {
  const { theme } = useTheme();
  const isLight = theme === "light";

  const trackRef = useRef<HTMLDivElement>(null);
  const scrollProgressRef = useRef(0);
  const sectionStopsRef = useRef<number[]>(
    JOURNEY_SECTIONS.map((s) => s.stopAt),
  );
  const pointerRef = useRef({ x: 0, y: 0 });
  const rafHudRef = useRef<number | null>(null);

  const [quality, setQuality] = useState<QualityTier>(() => detectQualityTier());
  const [progress, setProgress] = useState(0);
  const [sectionStops, setSectionStops] = useState<number[]>(() =>
    JOURNEY_SECTIONS.map((s) => s.stopAt),
  );
  const [soundOn, setSoundOn] = useState(false);
  const [discoveredIds, setDiscoveredIds] = useState<string[]>([]);
  const [tiltEnabled, setTiltEnabled] = useState(false);

  // Scene 2: Solar System
  const [solarPaused, setSolarPaused] = useState(false);
  const [solarSpeed, setSolarSpeed] = useState(1.6);
  const [selectedPlanetKey, setSelectedPlanetKey] =
    useState<PlanetSpec["key"] | null>(null);

  // Scene 3: Black Holes & Drop a Probe
  const [activeBlackHoleKey, setActiveBlackHoleKey] =
    useState<BlackHoleSpec["key"]>("sagA");
  const [probeRunId, setProbeRunId] = useState(0);
  const [probeTelemetry, setProbeTelemetry] = useState<ProbeTelemetry>({
    active: false,
    finished: false,
    dilationFactor: 1,
    stretchFactor: 1,
    distanceRs: 4.6,
  });

  // Scene 4: Galaxies & 3D Rotate/Zoom
  const [activeGalaxyKey, setActiveGalaxyKey] =
    useState<GalaxySpec["key"]>("milkyWay");
  const [galaxyZoom, setGalaxyZoom] = useState(1);
  const galaxyDragRotRef = useRef({ rx: 0.45, ry: 0.2 });

  // Scene 5: Scroll-Driven Rocket Launch + Real Missions
  const missionProgressRef = useRef(0);
  const [missionProgress, setMissionProgress] = useState(0);
  const manualMissionScrubRef = useRef(false);
  const [activeMissionKey, setActiveMissionKey] =
    useState<MissionSpec["key"]>("chandrayaan3");

  useEffect(() => {
    setQuality(detectQualityTier());
    setDiscoveredIds(loadDiscoveries());
    return () => {
      spaceAudio.stop();
    };
  }, []);

  const unlockBadge = useCallback((id: string) => {
    setDiscoveredIds(saveDiscovery(id));
  }, []);

  // Measure exact normalized DOM section offsets so HUD, Mini-Map & 3D Camera stay synced
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    const measure = () => {
      const maxScroll = Math.max(1, track.scrollHeight - window.innerHeight);
      const measured = JOURNEY_SECTIONS.map((s) => {
        const el = document.getElementById(`space-${s.id}`);
        return el ? Math.max(0, Math.min(1, el.offsetTop / maxScroll)) : s.stopAt;
      });
      sectionStopsRef.current = measured;
      setSectionStops(measured);
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(track);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  // GSAP ScrollTrigger continuous flight progress (0..1)
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    const trigger = ScrollTrigger.create({
      trigger: track,
      start: "top top",
      end: "bottom bottom",
      scrub: quality.reducedMotion ? 0 : 0.85,
      onUpdate: (self) => {
        scrollProgressRef.current = self.progress;
        const stops = sectionStopsRef.current;
        if (self.progress > (stops[2] ?? 0.4) - 0.04) {
          setSelectedPlanetKey(null);
        }
        if (self.progress < (stops[4] ?? 0.72) - 0.1) {
          manualMissionScrubRef.current = false;
        }
        if (!manualMissionScrubRef.current) {
          const mStart = Math.max(0, (stops[4] ?? 0.7) - 0.04);
          const mEnd = Math.max(mStart + 0.08, (stops[5] ?? 1) - 0.02);
          const derived = Math.max(
            0,
            Math.min(1, (self.progress - mStart) / (mEnd - mStart)),
          );
          missionProgressRef.current = derived;
        }

        if (rafHudRef.current === null) {
          rafHudRef.current = requestAnimationFrame(() => {
            rafHudRef.current = null;
            setProgress(scrollProgressRef.current);
            if (!manualMissionScrubRef.current) {
              setMissionProgress(missionProgressRef.current);
            }
          });
        }
      },
    });

    return () => {
      trigger.kill();
      if (rafHudRef.current !== null) {
        cancelAnimationFrame(rafHudRef.current);
      }
    };
  }, [quality.reducedMotion]);

  // Escape closes focused planet zoom
  useEffect(() => {
    if (!selectedPlanetKey) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedPlanetKey(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedPlanetKey]);

  // Pointer parallax + device orientation tilt (graceful permission fallback)
  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      if (window.innerWidth === 0 || window.innerHeight === 0) return;
      pointerRef.current.x = (e.clientX / window.innerWidth - 0.5) * 2;
      pointerRef.current.y = -(e.clientY / window.innerHeight - 0.5) * 2;
    };

    const onOrientation = (e: DeviceOrientationEvent) => {
      if (typeof e.gamma !== "number" || typeof e.beta !== "number") return;
      setTiltEnabled(true);
      pointerRef.current.x = Math.max(-1, Math.min(1, e.gamma / 30));
      pointerRef.current.y = Math.max(-1, Math.min(1, (e.beta - 35) / 30));
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("deviceorientation", onOrientation, {
      passive: true,
    });
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("deviceorientation", onOrientation);
    };
  }, []);

  const jumpToSection = useCallback(
    (id: JourneySectionId) => {
      if (id !== "solar-system") setSelectedPlanetKey(null);
      const el = document.getElementById(`space-${id}`);
      if (!el) return;
      el.scrollIntoView({
        behavior: quality.reducedMotion ? "auto" : "smooth",
        block: "start",
      });
    },
    [quality.reducedMotion],
  );

  const handleSelectPlanet = useCallback(
    (key: PlanetSpec["key"]) => {
      unlockBadge(key);
      setSelectedPlanetKey(key);
      const solarEl = document.getElementById("space-solar-system");
      if (solarEl && Math.abs(scrollProgressRef.current - 0.2) > 0.14) {
        solarEl.scrollIntoView({
          behavior: quality.reducedMotion ? "auto" : "smooth",
          block: "start",
        });
      }
    },
    [quality.reducedMotion, unlockBadge],
  );

  const handleSelectBlackHole = useCallback(
    (key: BlackHoleSpec["key"]) => {
      unlockBadge(key);
      setActiveBlackHoleKey(key);
    },
    [unlockBadge],
  );

  const handleDropProbe = useCallback(() => {
    unlockBadge(activeBlackHoleKey);
    setProbeRunId((n) => n + 1);
  }, [activeBlackHoleKey, unlockBadge]);

  const handleSelectGalaxy = useCallback(
    (key: GalaxySpec["key"]) => {
      unlockBadge(key);
      setActiveGalaxyKey(key);
    },
    [unlockBadge],
  );

  const handleSelectMission = useCallback(
    (key: MissionSpec["key"]) => {
      unlockBadge(key);
      setActiveMissionKey(key);
    },
    [unlockBadge],
  );

  const handleScrubMission = useCallback((val: number) => {
    manualMissionScrubRef.current = true;
    missionProgressRef.current = val;
    setMissionProgress(val);
  }, []);

  const handleBeginJourney = useCallback(async () => {
    unlockBadge("hero-launch");
    const DevOrient = window.DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<string>;
    };
    if (DevOrient && typeof DevOrient.requestPermission === "function") {
      try {
        await DevOrient.requestPermission();
      } catch {
        // user declined or unsupported
      }
    }
    jumpToSection("solar-system");
  }, [jumpToSection, unlockBadge]);

  const handleToggleSound = useCallback(async () => {
    const next = await spaceAudio.toggle();
    setSoundOn(next);
  }, []);

  const telemetry = useMemo(
    () => formatTelemetryDistance(progress, sectionStops),
    [progress, sectionStops],
  );

  return (
    <div className={styles.spaceRoot}>
      {/* Full-viewport lazy-loaded Three.js stage */}
      <div className={styles.canvasLayer} aria-hidden="true">
        <Suspense fallback={null}>
          <LazySpaceCanvas
            quality={quality}
            isLight={isLight}
            scrollProgressRef={scrollProgressRef}
            sectionStopsRef={sectionStopsRef}
            pointerRef={pointerRef}
            solarPaused={solarPaused}
            solarSpeed={solarSpeed}
            selectedPlanetKey={selectedPlanetKey}
            onSelectPlanet={handleSelectPlanet}
            activeBlackHoleKey={activeBlackHoleKey}
            probeRunId={probeRunId}
            onProbeUpdate={setProbeTelemetry}
            activeGalaxyKey={activeGalaxyKey}
            galaxyZoom={galaxyZoom}
            galaxyDragRotRef={galaxyDragRotRef}
            missionProgressRef={missionProgressRef}
          />
        </Suspense>
      </div>

      {/* Persistent Pilot Telemetry HUD + Side Mini-Map */}
      <SpaceHud
        activeSection={telemetry.section}
        distanceText={telemetry.distanceText}
        soundOn={soundOn}
        onToggleSound={handleToggleSound}
        discoveredIds={discoveredIds}
      />
      <SpaceMiniMap activeId={telemetry.section.id} onJump={jumpToSection} />

      {/* Continuous Scroll Journey Spine */}
      <div ref={trackRef} className={styles.scrollTrack}>
        {/* SCENE 1 — HERO */}
        <section
          id="space-hero"
          aria-label="VIDYA × SPACE Departure"
          className={`${styles.stageBand} !justify-end pb-20 sm:!justify-end sm:pb-24`}
        >
          <div
            className={`${styles.glassPanel} ${styles.interactive} mx-auto mt-[34vh] flex max-w-xl flex-col items-center rounded-2xl px-6 py-6 text-center sm:mt-[38vh] sm:px-8`}
          >
            <p className={styles.heroKicker}>
              Pilot Flight 01 · Departure From Earth
            </p>
            <h1 className="sr-only">VIDYA × SPACE — Explore the Cosmos</h1>
            <p className="mt-2.5 text-[15px] leading-relaxed text-[var(--sp-fg)] sm:text-base">
              A continuous outward voyage through our Solar System, relativistic
              black holes, deep galaxies, humanity&apos;s spacecraft, and the
              cosmic web.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleBeginJourney}
                className={styles.heroBtn}
              >
                <span>Begin journey</span>
                <ArrowDown size={15} />
              </button>
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--sp-muted)]">
                {tiltEnabled
                  ? "Tilt & Scroll active"
                  : "Move pointer or scroll"}
              </span>
            </div>
          </div>
        </section>

        {/* SCENE 2 — SOLAR SYSTEM */}
        <section
          id="space-solar-system"
          aria-label="The Solar System"
          className={`${styles.stageBand} justify-between pb-28 sm:pb-16`}
        >
          <PlanetToolsOverlay
            paused={solarPaused}
            onTogglePause={() => setSolarPaused((v) => !v)}
            speed={solarSpeed}
            onSpeedChange={setSolarSpeed}
            selectedPlanetKey={selectedPlanetKey}
            onSelectPlanet={handleSelectPlanet}
            onClearPlanet={() => setSelectedPlanetKey(null)}
            discoveredIds={discoveredIds}
          />
        </section>

        {/* SCENE 3 — BLACK HOLES */}
        <section
          id="space-black-holes"
          aria-label="Black Holes and Gravitational Lensing"
          className={`${styles.stageBand} justify-between pb-28 sm:pb-16`}
        >
          <BlackHolesOverlay
            activeKey={activeBlackHoleKey}
            onSelectBlackHole={handleSelectBlackHole}
            probeTelemetry={probeTelemetry}
            onDropProbe={handleDropProbe}
            discoveredIds={discoveredIds}
          />
        </section>

        {/* SCENE 4 — GALAXIES */}
        <section
          id="space-galaxies"
          aria-label="Galaxies Beyond"
          className={`${styles.stageBand} justify-between pb-28 sm:pb-16`}
        >
          <GalaxiesOverlay
            activeKey={activeGalaxyKey}
            onSelectGalaxy={handleSelectGalaxy}
            zoom={galaxyZoom}
            onZoomChange={setGalaxyZoom}
            dragRotationRef={galaxyDragRotRef}
            discoveredIds={discoveredIds}
          />
        </section>

        {/* SCENE 5 — MISSIONS & SCALE */}
        <section
          id="space-missions"
          aria-label="Spacecraft Missions and Cosmic Scale"
          className={`${styles.stageBand} justify-between pb-28 sm:pb-16`}
        >
          <MissionsOverlay
            missionProgress={missionProgress}
            onScrubMission={handleScrubMission}
            activeMissionKey={activeMissionKey}
            onSelectMission={handleSelectMission}
            discoveredIds={discoveredIds}
          />
        </section>

        {/* SCENE 6 — FINALE & QUIZ */}
        <section
          id="space-finale"
          aria-label="Cosmic Web Finale and Quiz"
          className={`${styles.stageBand} justify-start pb-28 sm:pb-20`}
        >
          <FinaleOverlay
            discoveredIds={discoveredIds}
            onReplay={() => jumpToSection("hero")}
          />
        </section>
      </div>
    </div>
  );
}
