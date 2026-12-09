"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { GALAXIES, type GalaxySpec } from "./data";
import type { QualityTier } from "./deviceTier";

export const GALAXY_ORIGIN: [number, number, number] = [0, 0, -106];

function buildGalaxyPoints(
  morphology: GalaxySpec["morphology"],
  count: number,
  coreHex: string,
  outerHex: string,
) {
  const pos = new Float32Array(count * 3);
  const cols = new Float32Array(count * 3);
  const coreCol = new THREE.Color(coreHex);
  const outerCol = new THREE.Color(outerHex);
  const temp = new THREE.Color();

  for (let i = 0; i < count; i++) {
    let x = 0;
    let y = 0;
    let z = 0;
    let mixRatio = 0;

    if (morphology === "spiral") {
      const arm = i % 4;
      const t = Math.pow(Math.random(), 0.78); // denser near center
      const r = t * 5.2;
      const baseAngle = (arm / 4) * Math.PI * 2;
      const spin = r * 1.15;
      const scatter = (Math.random() - 0.5) * (0.28 + r * 0.14);
      const a = baseAngle + spin + scatter;
      x = Math.cos(a) * r;
      z = Math.sin(a) * r;
      y = (Math.random() - 0.5) * (0.55 * (1 - t * 0.72));
      mixRatio = Math.min(1, t * 1.1);
    } else if (morphology === "elliptical") {
      // Smooth 3D triaxial de Vaucouleurs concentration
      const u = Math.random();
      const v = Math.random();
      const theta = u * Math.PI * 2;
      const phi = Math.acos(2 * v - 1);
      const r = Math.pow(Math.random(), 1.8) * 4.5;
      x = r * Math.sin(phi) * Math.cos(theta) * 1.25;
      y = r * Math.cos(phi) * 0.85;
      z = r * Math.sin(phi) * Math.sin(theta) * 1.05;
      mixRatio = Math.min(1, r / 4.2);
    } else {
      // Irregular galaxy: off-center bar + asymmetric star-forming knots
      const clump = i % 5;
      const centers = [
        [0, 0, 0],
        [-1.8, 0.4, 0.9],
        [2.0, -0.35, -0.8],
        [-0.7, -0.5, -1.7],
        [1.1, 0.65, 1.6],
      ];
      const c = centers[clump];
      const spread = clump === 0 ? 2.6 : 1.45;
      x = c[0] + (Math.random() - 0.5) * spread * 2;
      y = c[1] + (Math.random() - 0.5) * spread * 0.8;
      z = c[2] + (Math.random() - 0.5) * spread * 2;
      mixRatio = clump === 0 ? 0.25 : 0.6 + Math.random() * 0.4;
    }

    pos[i * 3] = x;
    pos[i * 3 + 1] = y;
    pos[i * 3 + 2] = z;

    temp.copy(coreCol).lerp(outerCol, mixRatio);
    cols[i * 3] = temp.r;
    cols[i * 3 + 1] = temp.g;
    cols[i * 3 + 2] = temp.b;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(cols, 3));
  return geo;
}

export default function Galaxies3D({
  quality,
  isLight,
  activeKey,
  zoom,
  dragRotationRef,
}: {
  quality: QualityTier;
  isLight: boolean;
  activeKey: GalaxySpec["key"];
  zoom: number;
  dragRotationRef: React.MutableRefObject<{ rx: number; ry: number }>;
}) {
  const { size } = useThree();
  const compact = size.width < 640;
  const spec = GALAXIES.find((g) => g.key === activeKey) ?? GALAXIES[0];
  const groupRef = useRef<THREE.Group>(null);

  const count = quality.isWeakDevice ? 1300 : 2800;
  const geo = useMemo(
    () =>
      buildGalaxyPoints(
        spec.morphology,
        count,
        isLight ? "#0f224d" : spec.coreColor,
        isLight ? "#8f370d" : spec.outerColor,
      ),
    [spec.morphology, spec.coreColor, spec.outerColor, count, isLight],
  );

  useEffect(() => {
    return () => {
      geo.dispose();
    };
  }, [geo]);

  useFrame((_, delta) => {
    const grp = groupRef.current;
    if (!grp) return;
    const dt = Math.min(delta, 0.05);
    if (!quality.reducedMotion) {
      dragRotationRef.current.ry += dt * 0.14;
    }
    grp.rotation.x +=
      (dragRotationRef.current.rx - grp.rotation.x) * Math.min(1, dt * 8);
    grp.rotation.y +=
      (dragRotationRef.current.ry - grp.rotation.y) * Math.min(1, dt * 8);

    const baseScale = (compact ? 0.74 : 1.0) * zoom;
    grp.scale.setScalar(
      THREE.MathUtils.lerp(grp.scale.x, baseScale, Math.min(1, dt * 6)),
    );
  });

  return (
    <group position={GALAXY_ORIGIN}>
      <group ref={groupRef} rotation={[0.45, 0.2, 0]}>
        <points geometry={geo}>
          <pointsMaterial
            vertexColors
            size={isLight ? 0.145 : 0.11}
            transparent
            opacity={isLight ? 0.92 : 0.92}
            depthWrite={false}
          />
        </points>
        {/* Soft core glow */}
        <mesh>
          <sphereGeometry args={[0.45, 20, 20]} />
          <meshBasicMaterial
            color={isLight ? "#162d61" : spec.coreColor}
            transparent
            opacity={isLight ? 0.42 : 0.42}
            depthWrite={false}
          />
        </mesh>
      </group>
    </group>
  );
}
