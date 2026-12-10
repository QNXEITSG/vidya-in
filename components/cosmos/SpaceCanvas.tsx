"use client";

import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import HeroStage3D from "./HeroStage3D";
import SolarSystem3D, { SOLAR_ORIGIN } from "./SolarSystem3D";
import BlackHoles3D, {
  BLACK_HOLE_ORIGIN,
  type ProbeTelemetry,
} from "./BlackHoles3D";
import Galaxies3D, { GALAXY_ORIGIN } from "./Galaxies3D";
import Missions3D, { MISSIONS_ORIGIN } from "./Missions3D";
import CosmicWeb3D, { FINALE_ORIGIN } from "./CosmicWeb3D";
import {
  type BlackHoleSpec,
  type GalaxySpec,
  PLANETS,
  type PlanetSpec,
} from "./data";
import { JOURNEY_SECTIONS } from "./sections";
import type { QualityTier } from "./deviceTier";

/**
 * Toggles child group visibility without React re-renders so faraway 3D scenes
 * incur zero GPU draw cost on mid-range mobile devices.
 */
function DistanceGate({
  originZ,
  minDelta = -6,
  maxDelta = 28,
  children,
}: {
  originZ: number;
  minDelta?: number;
  maxDelta?: number;
  children: ReactNode;
}) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ camera }) => {
    if (!ref.current) return;
    const dz = camera.position.z - originZ;
    ref.current.visible = dz >= minDelta && dz <= maxDelta;
  });
  return <group ref={ref}>{children}</group>;
}

function CameraFlightRig({
  scrollProgressRef,
  sectionStopsRef,
  pointerRef,
  reducedMotion,
  selectedPlanetKey,
  planetPositionsRef,
}: {
  scrollProgressRef: React.MutableRefObject<number>;
  sectionStopsRef: React.MutableRefObject<number[]>;
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
  reducedMotion: boolean;
  selectedPlanetKey: string | null;
  planetPositionsRef: React.MutableRefObject<Record<string, THREE.Vector3>>;
}) {
  const { camera, size } = useThree();
  const compact = size.width < 640;
  const targetPos = useMemo(() => new THREE.Vector3(), []);
  const targetLook = useMemo(() => new THREE.Vector3(), []);
  const currentLook = useMemo(() => new THREE.Vector3(0, 0, 0), []);
  const smoothScroll = useRef(0);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const goal = scrollProgressRef.current;

    if (reducedMotion) {
      smoothScroll.current = goal;
    } else {
      smoothScroll.current +=
        (goal - smoothScroll.current) * Math.min(1, dt * 6);
    }

    const p = Math.max(0, Math.min(1, smoothScroll.current));
    const stops = sectionStopsRef.current;

    const planetVec = selectedPlanetKey
      ? planetPositionsRef.current[selectedPlanetKey]
      : undefined;
    if (selectedPlanetKey && planetVec && p < (stops[2] ?? 0.4) - 0.04) {
      const spec = PLANETS.find((pl) => pl.key === selectedPlanetKey);
      const vr = spec?.visualRadius ?? 0.35;
      const distBack = (compact ? 2.4 : 2.1) + vr * 2.2;
      targetPos.set(
        planetVec.x + (reducedMotion ? 0 : pointerRef.current.x * 0.25),
        planetVec.y + 0.55 + vr * 0.9,
        planetVec.z + distBack,
      );
      targetLook.set(planetVec.x, planetVec.y - 0.18, planetVec.z);

      camera.position.lerp(targetPos, reducedMotion ? 1 : Math.min(1, dt * 5));
      currentLook.lerp(targetLook, reducedMotion ? 1 : Math.min(1, dt * 6));
      camera.lookAt(currentLook);
      return;
    }

    let aIdx = 0;
    let bIdx = JOURNEY_SECTIONS.length - 1;
    for (let i = 0; i < JOURNEY_SECTIONS.length - 1; i++) {
      const sA = stops[i] ?? JOURNEY_SECTIONS[i].stopAt;
      const sB = stops[i + 1] ?? JOURNEY_SECTIONS[i + 1].stopAt;
      if (p >= sA && p <= sB) {
        aIdx = i;
        bIdx = i + 1;
        break;
      }
      if (p > sB) {
        aIdx = i + 1;
        bIdx = Math.min(JOURNEY_SECTIONS.length - 1, i + 2);
      }
    }
    const a = JOURNEY_SECTIONS[aIdx];
    const b = JOURNEY_SECTIONS[bIdx];
    const sStart = stops[aIdx] ?? a.stopAt;
    const sEnd = stops[bIdx] ?? b.stopAt;
    const span = Math.max(0.0001, sEnd - sStart);
    const localT =
      aIdx === bIdx ? 1 : Math.max(0, Math.min(1, (p - sStart) / span));
    const eased = localT * localT * (3 - 2 * localT);

    const solarBoost =
      a.id === "solar-system" || b.id === "solar-system"
        ? compact
          ? 2.2 * Math.sin(Math.min(1, Math.max(0, (p - 0.06) / 0.22)) * Math.PI)
          : 0
        : 0;

    targetPos.set(
      THREE.MathUtils.lerp(a.cameraPos[0], b.cameraPos[0], eased) +
        (reducedMotion ? 0 : pointerRef.current.x * 0.45),
      THREE.MathUtils.lerp(a.cameraPos[1], b.cameraPos[1], eased) +
        solarBoost +
        (reducedMotion ? 0 : pointerRef.current.y * 0.3),
      THREE.MathUtils.lerp(a.cameraPos[2], b.cameraPos[2], eased),
    );
    targetLook.set(
      THREE.MathUtils.lerp(a.lookAt[0], b.lookAt[0], eased),
      THREE.MathUtils.lerp(a.lookAt[1], b.lookAt[1], eased),
      THREE.MathUtils.lerp(a.lookAt[2], b.lookAt[2], eased),
    );

    camera.position.lerp(targetPos, reducedMotion ? 1 : Math.min(1, dt * 7));
    currentLook.lerp(targetLook, reducedMotion ? 1 : Math.min(1, dt * 7));
    camera.lookAt(currentLook);
  });

  return null;
}

export default function SpaceCanvas({
  quality,
  isLight,
  scrollProgressRef,
  sectionStopsRef,
  pointerRef,
  solarPaused,
  solarSpeed,
  selectedPlanetKey,
  onSelectPlanet,
  activeBlackHoleKey,
  probeRunId,
  onProbeUpdate,
  activeGalaxyKey,
  galaxyZoom,
  galaxyDragRotRef,
  missionProgressRef,
  onContextLost,
}: {
  quality: QualityTier;
  isLight: boolean;
  scrollProgressRef: React.MutableRefObject<number>;
  sectionStopsRef: React.MutableRefObject<number[]>;
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
  solarPaused: boolean;
  solarSpeed: number;
  selectedPlanetKey: PlanetSpec["key"] | null;
  onSelectPlanet: (key: PlanetSpec["key"]) => void;
  activeBlackHoleKey: BlackHoleSpec["key"];
  probeRunId: number;
  onProbeUpdate: (t: ProbeTelemetry) => void;
  activeGalaxyKey: GalaxySpec["key"];
  galaxyZoom: number;
  galaxyDragRotRef: React.MutableRefObject<{ rx: number; ry: number }>;
  missionProgressRef: React.MutableRefObject<number>;
  onContextLost?: () => void;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const planetPositionsRef = useRef<Record<string, THREE.Vector3>>({});
  const [tabVisible, setTabVisible] = useState(true);
  const [inView, setInView] = useState(true);

  useEffect(() => {
    const onVis = () => setTabVisible(!document.hidden);
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => setInView(entries[0]?.isIntersecting ?? true),
      { threshold: 0.02 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const active = tabVisible && inView;

  return (
    <div ref={wrapRef} className="h-full w-full">
      <Canvas
        dpr={quality.dpr}
        frameloop={active ? "always" : "never"}
        camera={{ fov: 50, near: 0.1, far: 450, position: [0, 0.3, 15.5] }}
        gl={{
          antialias: !quality.isWeakDevice,
          alpha: true,
          powerPreference: "high-performance",
        }}
        onCreated={({ gl }) => {
          gl.domElement.addEventListener(
            "webglcontextlost",
            (e) => {
              e.preventDefault();
              onContextLost?.();
            },
            { once: true },
          );
        }}
        style={{ width: "100%", height: "100%" }}
      >
        <CameraFlightRig
          scrollProgressRef={scrollProgressRef}
          sectionStopsRef={sectionStopsRef}
          pointerRef={pointerRef}
          reducedMotion={quality.reducedMotion}
          selectedPlanetKey={selectedPlanetKey}
          planetPositionsRef={planetPositionsRef}
        />

        <HeroStage3D
          quality={quality}
          isLight={isLight}
          scrollProgressRef={scrollProgressRef}
          pointerRef={pointerRef}
        />

        <DistanceGate originZ={SOLAR_ORIGIN[2]} minDelta={-6} maxDelta={25}>
          <SolarSystem3D
            quality={quality}
            isLight={isLight}
            paused={solarPaused}
            speedMultiplier={solarSpeed}
            selectedPlanetKey={selectedPlanetKey}
            onSelectPlanet={onSelectPlanet}
            planetPositionsRef={planetPositionsRef}
          />
        </DistanceGate>

        <DistanceGate originZ={BLACK_HOLE_ORIGIN[2]} minDelta={-6} maxDelta={26}>
          <BlackHoles3D
            quality={quality}
            isLight={isLight}
            activeKey={activeBlackHoleKey}
            probeRunId={probeRunId}
            onProbeUpdate={onProbeUpdate}
          />
        </DistanceGate>

        <DistanceGate originZ={GALAXY_ORIGIN[2]} minDelta={-6} maxDelta={28}>
          <Galaxies3D
            quality={quality}
            isLight={isLight}
            activeKey={activeGalaxyKey}
            zoom={galaxyZoom}
            dragRotationRef={galaxyDragRotRef}
          />
        </DistanceGate>

        <DistanceGate originZ={MISSIONS_ORIGIN[2]} minDelta={-6} maxDelta={26}>
          <Missions3D
            quality={quality}
            isLight={isLight}
            missionProgressRef={missionProgressRef}
          />
        </DistanceGate>

        <DistanceGate originZ={FINALE_ORIGIN[2]} minDelta={-14} maxDelta={34}>
          <CosmicWeb3D quality={quality} isLight={isLight} />
        </DistanceGate>
      </Canvas>
    </div>
  );
}
