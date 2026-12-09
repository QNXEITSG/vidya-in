"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { QualityTier } from "./deviceTier";

export const FINALE_ORIGIN: [number, number, number] = [0, 0, -182];

/**
 * 3D Cosmic Web filament network representing supercluster nodes connected
 * by large-scale dark-matter / baryonic filaments at the observable horizon.
 */
export default function CosmicWeb3D({
  quality,
  isLight,
}: {
  quality: QualityTier;
  isLight: boolean;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const nodeCount = quality.isWeakDevice ? 38 : 64;

  const { nodesGeo, linesGeo } = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i < nodeCount; i++) {
      // Spread points inside an organic flattened volume
      const angle = Math.random() * Math.PI * 2;
      const rad = 2.5 + Math.random() * 11.5;
      pts.push(
        new THREE.Vector3(
          Math.cos(angle) * rad,
          (Math.random() - 0.5) * 8.5,
          Math.sin(angle) * rad,
        ),
      );
    }

    const nodePositions = new Float32Array(nodeCount * 3);
    pts.forEach((p, i) => {
      nodePositions[i * 3] = p.x;
      nodePositions[i * 3 + 1] = p.y;
      nodePositions[i * 3 + 2] = p.z;
    });

    const linePositions: number[] = [];
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        if (pts[i].distanceTo(pts[j]) < 4.9) {
          linePositions.push(
            pts[i].x,
            pts[i].y,
            pts[i].z,
            pts[j].x,
            pts[j].y,
            pts[j].z,
          );
        }
      }
    }

    const nGeo = new THREE.BufferGeometry();
    nGeo.setAttribute("position", new THREE.BufferAttribute(nodePositions, 3));

    const lGeo = new THREE.BufferGeometry();
    lGeo.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(linePositions, 3),
    );

    return { nodesGeo: nGeo, linesGeo: lGeo };
  }, [nodeCount]);

  useEffect(() => {
    return () => {
      nodesGeo.dispose();
      linesGeo.dispose();
    };
  }, [nodesGeo, linesGeo]);

  useFrame((_, delta) => {
    if (!groupRef.current || quality.reducedMotion) return;
    const dt = Math.min(delta, 0.05);
    groupRef.current.rotation.y += dt * 0.055;
    groupRef.current.rotation.x += dt * 0.015;
  });

  return (
    <group position={FINALE_ORIGIN}>
      <group ref={groupRef}>
        <lineSegments geometry={linesGeo}>
          <lineBasicMaterial
            color={isLight ? "#153675" : "#7dd3ff"}
            transparent
            opacity={isLight ? 0.56 : 0.28}
          />
        </lineSegments>
        <points geometry={nodesGeo}>
          <pointsMaterial
            color={isLight ? "#8f380e" : "#ffb37d"}
            size={isLight ? 0.28 : 0.22}
            transparent
            opacity={0.95}
            depthWrite={false}
          />
        </points>
      </group>
    </group>
  );
}
