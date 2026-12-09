"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { PLANETS, type PlanetSpec } from "./data";
import type { QualityTier } from "./deviceTier";

export const SOLAR_ORIGIN: [number, number, number] = [0, 0, -28];

/** Initial orbital angles seeded deterministically so planets spread gracefully */
const INITIAL_ANGLES = [0.4, 1.9, 3.1, 4.4, 0.9, 2.7, 5.1, 3.8];

function PlanetMesh({
  spec,
  index,
  paused,
  speedMultiplier,
  selected,
  systemScale,
  onSelectPlanet,
  planetPositionsRef,
  reducedMotion,
  isLight,
}: {
  spec: PlanetSpec;
  index: number;
  paused: boolean;
  speedMultiplier: number;
  selected: boolean;
  systemScale: number;
  onSelectPlanet: (key: PlanetSpec["key"]) => void;
  planetPositionsRef: React.MutableRefObject<Record<string, THREE.Vector3>>;
  reducedMotion: boolean;
  isLight: boolean;
}) {
  const [hovered, setHovered] = useState(false);
  const groupRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Mesh>(null);
  const moonRefs = useRef<(THREE.Mesh | null)[]>([]);
  const angleRef = useRef(INITIAL_ANGLES[index % INITIAL_ANGLES.length]);
  const moonAnglesRef = useRef<number[]>(
    (spec.moons ?? []).map((_, mi) => mi * 1.9),
  );

  // Accurate relative orbital speed: omega = baseRate * (365.25 / periodDays)
  // Scaled cleanly so Earth = 0.24 rad/s at 1x speed (Mercury ~1.0 rad/s, Neptune ~0.0015 rad/s -> boost at high speed!)
  const baseOmega = (365.25 / spec.periodDays) * 0.22;

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (!paused && !reducedMotion) {
      angleRef.current += baseOmega * speedMultiplier * dt;
    }

    const r = spec.orbitRadius;
    const x = Math.cos(angleRef.current) * r;
    const z = Math.sin(angleRef.current) * r;

    if (groupRef.current) {
      groupRef.current.position.set(x, 0, z);
      const worldPos =
        planetPositionsRef.current[spec.key] ?? new THREE.Vector3();
      worldPos.set(
        SOLAR_ORIGIN[0] + x * systemScale,
        SOLAR_ORIGIN[1],
        SOLAR_ORIGIN[2] + z * systemScale,
      );
      planetPositionsRef.current[spec.key] = worldPos;
    }

    if (bodyRef.current && !paused && !reducedMotion) {
      bodyRef.current.rotation.y += dt * 0.55;
    }

    if (spec.moons) {
      spec.moons.forEach((m, mi) => {
        const mesh = moonRefs.current[mi];
        if (!mesh) return;
        if (!paused && !reducedMotion) {
          moonAnglesRef.current[mi] +=
            m.speed * Math.max(0.25, Math.min(8, speedMultiplier)) * dt;
        }
        const a = moonAnglesRef.current[mi];
        mesh.position.set(
          Math.cos(a) * m.dist,
          Math.sin(a * 0.5) * 0.04,
          Math.sin(a) * m.dist,
        );
      });
    }
  });

  useEffect(() => {
    document.body.style.cursor = hovered ? "pointer" : "";
    return () => {
      document.body.style.cursor = "";
    };
  }, [hovered]);

  // Precompute orbit line points in the XZ plane
  const orbitPoints = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    const segs = 96;
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      pts.push(
        new THREE.Vector3(
          Math.cos(a) * spec.orbitRadius,
          0,
          Math.sin(a) * spec.orbitRadius,
        ),
      );
    }
    return pts;
  }, [spec.orbitRadius]);

  const orbitGeo = useMemo(
    () => new THREE.BufferGeometry().setFromPoints(orbitPoints),
    [orbitPoints],
  );

  useEffect(() => {
    return () => {
      orbitGeo.dispose();
    };
  }, [orbitGeo]);

  const highlight = hovered || selected;
  const tiltRad = THREE.MathUtils.degToRad(spec.axialTiltDeg);

  return (
    <>
      {/* Orbit ring */}
      <lineLoop geometry={orbitGeo}>
        <lineBasicMaterial
          color={
            highlight
              ? spec.accent
              : isLight
                ? "#4c5a7d"
                : "#6d7ba6"
          }
          transparent
          opacity={highlight ? 0.65 : isLight ? 0.25 : 0.16}
        />
      </lineLoop>

      {/* Planet assembly */}
      <group
        ref={groupRef}
        position={[
          Math.cos(INITIAL_ANGLES[index % INITIAL_ANGLES.length]) *
            spec.orbitRadius,
          0,
          Math.sin(INITIAL_ANGLES[index % INITIAL_ANGLES.length]) *
            spec.orbitRadius,
        ]}
      >
        {/* Tilted spin & ring frame */}
        <group rotation={[tiltRad, 0, 0]}>
          <mesh
            ref={bodyRef}
            scale={highlight ? 1.14 : 1}
          >
            <sphereGeometry args={[spec.visualRadius, 28, 28]} />
            <meshStandardMaterial
              color={spec.color}
              roughness={0.62}
              metalness={0.08}
              emissive={spec.color}
              emissiveIntensity={highlight ? 0.22 : 0.08}
            />
          </mesh>

          {spec.ring && (
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <ringGeometry args={[spec.ring.inner, spec.ring.outer, 64]} />
              <meshBasicMaterial
                color={spec.ring.color}
                side={THREE.DoubleSide}
                transparent
                opacity={0.72}
              />
            </mesh>
          )}
        </group>

        {/* Selection / hover halo */}
        {highlight && (
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry
              args={[spec.visualRadius * 1.45, spec.visualRadius * 1.62, 40]}
            />
            <meshBasicMaterial
              color={spec.accent}
              side={THREE.DoubleSide}
              transparent
              opacity={0.85}
            />
          </mesh>
        )}

        {/* Planet's moons */}
        {spec.moons?.map((m, mi) => (
          <mesh
            key={mi}
            ref={(el) => {
              moonRefs.current[mi] = el;
            }}
          >
            <sphereGeometry args={[m.radius, 12, 12]} />
            <meshStandardMaterial
              color={m.color}
              roughness={0.75}
              emissive={m.color}
              emissiveIntensity={0.06}
            />
          </mesh>
        ))}

        {/* Generous invisible hit-sphere for easy touch & pointer picking */}
        <mesh
          onPointerOver={(e) => {
            e.stopPropagation();
            setHovered(true);
          }}
          onPointerOut={() => setHovered(false)}
          onClick={(e) => {
            e.stopPropagation();
            onSelectPlanet(spec.key);
          }}
        >
          <sphereGeometry args={[Math.max(spec.visualRadius * 2.1, 0.56), 12, 12]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      </group>
    </>
  );
}

/**
 * 3D Asteroid Belt instanced between Mars (r=4.15) and Jupiter (r=5.55).
 */
function AsteroidBelt({
  count,
  paused,
  speedMultiplier,
  reducedMotion,
  isLight,
}: {
  count: number;
  paused: boolean;
  speedMultiplier: number;
  reducedMotion: boolean;
  isLight: boolean;
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const seeds = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        radius: 4.55 + (i % 7) * 0.085 + Math.random() * 0.14,
        angle: (i / count) * Math.PI * 2 + Math.random() * 0.25,
        y: (Math.random() - 0.5) * 0.28,
        size: 0.025 + Math.random() * 0.032,
        speed: 0.055 + Math.random() * 0.025,
      })),
    [count],
  );

  useEffect(() => {
    const inst = meshRef.current;
    if (!inst) return;
    seeds.forEach((a, i) => {
      dummy.position.set(
        Math.cos(a.angle) * a.radius,
        a.y,
        Math.sin(a.angle) * a.radius,
      );
      dummy.scale.setScalar(a.size);
      dummy.rotation.set(a.angle, a.y * 4, a.angle * 0.5);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    });
    inst.instanceMatrix.needsUpdate = true;
  }, [dummy, seeds]);

  useFrame((_, delta) => {
    const inst = meshRef.current;
    if (!inst || paused || reducedMotion) return;
    const dt = Math.min(delta, 0.05);
    inst.rotation.y += dt * 0.045 * speedMultiplier;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]}>
      <dodecahedronGeometry args={[1, 0]} />
      <meshStandardMaterial
        color={isLight ? "#6d685e" : "#a9a39b"}
        roughness={0.9}
        metalness={0.1}
      />
    </instancedMesh>
  );
}

export default function SolarSystem3D({
  quality,
  isLight,
  paused,
  speedMultiplier,
  selectedPlanetKey,
  onSelectPlanet,
  planetPositionsRef,
}: {
  quality: QualityTier;
  isLight: boolean;
  paused: boolean;
  speedMultiplier: number;
  selectedPlanetKey: string | null;
  onSelectPlanet: (key: PlanetSpec["key"]) => void;
  planetPositionsRef: React.MutableRefObject<Record<string, THREE.Vector3>>;
}) {
  const { size } = useThree();
  const compact = size.width < 640;
  const sunGlowRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (sunGlowRef.current && !quality.reducedMotion) {
      const pulse = 1 + Math.sin(state.clock.elapsedTime * 1.4) * 0.05;
      sunGlowRef.current.scale.setScalar(pulse);
    }
  });

  // Scale down system gently on portrait mobile so all 8 orbits stay framed
  const systemScale = compact ? 0.68 : 1;

  return (
    <group position={SOLAR_ORIGIN} scale={systemScale}>
      <ambientLight intensity={isLight ? 0.85 : 0.42} />
      <pointLight
        position={[0, 0, 0]}
        intensity={isLight ? 2.8 : 4.2}
        distance={36}
        decay={1.2}
        color="#ffe6b0"
      />

      {/* Sun + corona glow */}
      <mesh>
        <sphereGeometry args={[0.88, 32, 32]} />
        <meshBasicMaterial color="#ffd77d" />
      </mesh>
      <mesh ref={sunGlowRef}>
        <sphereGeometry args={[1.28, 24, 24]} />
        <meshBasicMaterial
          color="#ffb154"
          transparent
          opacity={0.22}
          depthWrite={false}
        />
      </mesh>

      {/* Main asteroid belt */}
      <AsteroidBelt
        count={quality.isWeakDevice ? 110 : 220}
        paused={paused}
        speedMultiplier={speedMultiplier}
        reducedMotion={quality.reducedMotion}
        isLight={isLight}
      />

      {/* 8 Planets */}
      {PLANETS.map((planet, idx) => (
        <PlanetMesh
          key={planet.key}
          spec={planet}
          index={idx}
          paused={paused}
          speedMultiplier={speedMultiplier}
          selected={selectedPlanetKey === planet.key}
          systemScale={systemScale}
          onSelectPlanet={onSelectPlanet}
          planetPositionsRef={planetPositionsRef}
          reducedMotion={quality.reducedMotion}
          isLight={isLight}
        />
      ))}
    </group>
  );
}
