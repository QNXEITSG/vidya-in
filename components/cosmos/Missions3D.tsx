"use client";

import { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { QualityTier } from "./deviceTier";

export const MISSIONS_ORIGIN: [number, number, number] = [0, 0, -140];

export function computeMissionStage(m: number) {
  if (m < 0.2) {
    const tMinus = Math.max(0, Math.ceil((1 - m / 0.2) * 10));
    return { phase: "COUNTDOWN", code: `T-${tMinus}s`, stageSeparated: false, fairingOpen: false };
  }
  if (m < 0.5) {
    return { phase: "LIFTOFF & ASCENT", code: "STAGE 1 BURN", stageSeparated: false, fairingOpen: false };
  }
  if (m < 0.74) {
    return { phase: "STAGE SEPARATION", code: "MECO · STAGE 2", stageSeparated: true, fairingOpen: false };
  }
  return { phase: "PAYLOAD DEPLOYMENT", code: "DEEP SPACE CRUISE", stageSeparated: true, fairingOpen: true };
}

export default function Missions3D({
  quality,
  isLight,
  missionProgressRef,
}: {
  quality: QualityTier;
  isLight: boolean;
  missionProgressRef: React.MutableRefObject<number>;
}) {
  const { size } = useThree();
  const compact = size.width < 640;

  const stackRef = useRef<THREE.Group>(null);
  const stage1Ref = useRef<THREE.Group>(null);
  const stage2Ref = useRef<THREE.Group>(null);
  const fairingLeftRef = useRef<THREE.Mesh>(null);
  const fairingRightRef = useRef<THREE.Mesh>(null);
  const flame1Ref = useRef<THREE.Mesh>(null);
  const flame2Ref = useRef<THREE.Mesh>(null);
  const padRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    const m = Math.max(0, Math.min(1, missionProgressRef.current));
    const t = state.clock.elapsedTime;
    const jitter =
      !quality.reducedMotion && m > 0.16 && m < 0.7
        ? Math.sin(t * 45) * 0.015
        : 0;

    // Whole rocket rises smoothly after T-0 (m >= 0.2)
    const ascent = m < 0.2 ? 0 : Math.pow((m - 0.2) / 0.8, 1.35) * 3.8;
    if (stackRef.current) {
      stackRef.current.position.set(jitter, -1.75 + ascent, 0);
      stackRef.current.rotation.z =
        m > 0.25 ? -Math.min(0.18, (m - 0.25) * 0.26) : 0;
    }

    // Launch pad recedes downward as vehicle climbs
    if (padRef.current) {
      padRef.current.position.set(0, -2.55 - ascent * 0.45, 0);
    }

    // Stage 1 booster detaches after m >= 0.5
    if (stage1Ref.current) {
      const sep = m < 0.5 ? 0 : (m - 0.5) / 0.5;
      stage1Ref.current.position.set(-sep * 0.55, -sep * 3.4, 0);
      stage1Ref.current.rotation.z = sep * 0.42;
      stage1Ref.current.visible = sep < 0.92;
    }

    // Main stage 1 plume
    if (flame1Ref.current) {
      const burning = m >= 0.17 && m < 0.52;
      flame1Ref.current.visible = burning;
      if (burning) {
        const flicker = quality.reducedMotion ? 1 : 0.88 + Math.sin(t * 36) * 0.14;
        flame1Ref.current.scale.set(1, flicker, 1);
      }
    }

    // Second stage vacuum engine plume
    if (flame2Ref.current) {
      const burning2 = m >= 0.52;
      flame2Ref.current.visible = burning2;
      if (burning2) {
        const flicker = quality.reducedMotion ? 1 : 0.9 + Math.cos(t * 28) * 0.12;
        flame2Ref.current.scale.set(1, flicker, 1);
      }
    }

    // Fairing halves split outward cleanly after m >= 0.72
    const fairSep = m < 0.72 ? 0 : Math.min(1, (m - 0.72) / 0.24);
    if (fairingLeftRef.current) {
      fairingLeftRef.current.position.set(-0.08 - fairSep * 0.95, 1.48 - fairSep * 0.4, 0);
      fairingLeftRef.current.rotation.z = fairSep * 0.55;
      fairingLeftRef.current.visible = fairSep < 0.95;
    }
    if (fairingRightRef.current) {
      fairingRightRef.current.position.set(0.08 + fairSep * 0.95, 1.48 - fairSep * 0.4, 0);
      fairingRightRef.current.rotation.z = -fairSep * 0.55;
      fairingRightRef.current.visible = fairSep < 0.95;
    }
  });

  const stageScale = compact ? 0.82 : 1;

  return (
    <group position={MISSIONS_ORIGIN} scale={stageScale}>
      <ambientLight intensity={isLight ? 0.95 : 0.5} />
      <directionalLight position={[4, 6, 5]} intensity={1.7} color="#fff7ea" />

      {/* Launch pad frame */}
      <group ref={padRef} position={[0, -2.55, 0]}>
        <mesh position={[0, -0.08, 0]}>
          <cylinderGeometry args={[1.35, 1.55, 0.16, 24]} />
          <meshStandardMaterial color={isLight ? "#5b647d" : "#22293e"} metalness={0.4} roughness={0.6} />
        </mesh>
        <mesh position={[-0.75, 0.9, 0]}>
          <boxGeometry args={[0.1, 1.9, 0.1]} />
          <meshStandardMaterial color={isLight ? "#6d7792" : "#3a4566"} />
        </mesh>
      </group>

      {/* Multi-stage Launch Vehicle Stack */}
      <group ref={stackRef} position={[0, -1.75, 0]}>
        {/* First Stage Booster */}
        <group ref={stage1Ref}>
          <mesh position={[0, 0, 0]}>
            <cylinderGeometry args={[0.24, 0.26, 1.45, 20]} />
            <meshStandardMaterial color="#e8ebf2" roughness={0.38} metalness={0.2} />
          </mesh>
          {/* Side strap-on boosters */}
          <mesh position={[-0.31, -0.1, 0]}>
            <cylinderGeometry args={[0.1, 0.11, 1.15, 14]} />
            <meshStandardMaterial color="#d2d8e4" roughness={0.4} />
          </mesh>
          <mesh position={[0.31, -0.1, 0]}>
            <cylinderGeometry args={[0.1, 0.11, 1.15, 14]} />
            <meshStandardMaterial color="#d2d8e4" roughness={0.4} />
          </mesh>
          {/* Stage 1 exhaust plume */}
          <mesh ref={flame1Ref} position={[0, -1.12, 0]} rotation={[Math.PI, 0, 0]} visible={false}>
            <coneGeometry args={[0.24, 0.95, 16]} />
            <meshBasicMaterial color="#ff9d4d" transparent opacity={0.9} />
          </mesh>
        </group>

        {/* Second Stage + Exposed Deep Space Spacecraft */}
        <group ref={stage2Ref}>
          <mesh position={[0, 1.02, 0]}>
            <cylinderGeometry args={[0.21, 0.23, 0.62, 20]} />
            <meshStandardMaterial color="#3c4b75" roughness={0.35} metalness={0.45} />
          </mesh>
          {/* Spacecraft golden bus & dish revealed when fairing opens */}
          <mesh position={[0, 1.44, 0]}>
            <cylinderGeometry args={[0.11, 0.12, 0.26, 12]} />
            <meshStandardMaterial color="#e6b655" metalness={0.75} roughness={0.25} />
          </mesh>
          <mesh position={[0, 1.62, 0]}>
            <coneGeometry args={[0.15, 0.1, 16, 1, true]} />
            <meshStandardMaterial color="#f5ecd6" side={THREE.DoubleSide} metalness={0.4} />
          </mesh>
          {/* Fairing halves */}
          <mesh ref={fairingLeftRef} position={[-0.08, 1.48, 0]}>
            <cylinderGeometry args={[0.04, 0.19, 0.56, 16, 1, false, Math.PI * 0.5, Math.PI]} />
            <meshStandardMaterial color="#f2f4fa" roughness={0.3} />
          </mesh>
          <mesh ref={fairingRightRef} position={[0.08, 1.48, 0]}>
            <cylinderGeometry args={[0.04, 0.19, 0.56, 16, 1, false, -Math.PI * 0.5, Math.PI]} />
            <meshStandardMaterial color="#f2f4fa" roughness={0.3} />
          </mesh>

          {/* Stage 2 cyan vacuum plume */}
          <mesh ref={flame2Ref} position={[0, 0.42, 0]} rotation={[Math.PI, 0, 0]} visible={false}>
            <coneGeometry args={[0.16, 0.62, 16]} />
            <meshBasicMaterial color="#7dd3ff" transparent opacity={0.85} />
          </mesh>
        </group>
      </group>
    </group>
  );
}
