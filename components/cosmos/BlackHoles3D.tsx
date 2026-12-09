"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { BLACK_HOLES, type BlackHoleSpec } from "./data";
import type { QualityTier } from "./deviceTier";

export const BLACK_HOLE_ORIGIN: [number, number, number] = [0, 0, -68];

export type ProbeTelemetry = {
  active: boolean;
  finished: boolean;
  dilationFactor: number; // sqrt(1 - rs/r) -> 1 far away, ~0 at horizon
  stretchFactor: number; // 1x -> 5.5x spaghettification
  distanceRs: number; // current r / rs
};

export default function BlackHoles3D({
  quality,
  isLight,
  activeKey,
  probeRunId,
  onProbeUpdate,
}: {
  quality: QualityTier;
  isLight: boolean;
  activeKey: BlackHoleSpec["key"];
  probeRunId: number;
  onProbeUpdate: (t: ProbeTelemetry) => void;
}) {
  const spec =
    BLACK_HOLES.find((b) => b.key === activeKey) ?? BLACK_HOLES[0];

  // Gravitational Lensing Shader Billboard (bends background light & forms photon ring)
  const lensingMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: {
          uTime: { value: 0 },
          uInnerColor: { value: new THREE.Color(spec.diskInnerColor) },
          uOuterColor: { value: new THREE.Color(spec.diskOuterColor) },
          uLightMode: { value: 0 },
          uReduced: { value: quality.reducedMotion ? 1 : 0 },
        },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main() {
            vUv = uv * 2.0 - 1.0;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uTime;
          uniform vec3 uInnerColor;
          uniform vec3 uOuterColor;
          uniform float uLightMode;
          uniform float uReduced;
          varying vec2 vUv;

          void main() {
            float r = length(vUv);
            if (r > 1.0) discard;

            // Shadow / event horizon cutoff + bright lensed Einstein photon ring
            float horizon = smoothstep(0.22, 0.255, r);
            float photonRing = exp(-pow((r - 0.265) * 30.0, 2.0)) * 1.45;

            // Warped polar coordinates simulating bent background starlight
            float theta = atan(vUv.y, vUv.x);
            float bend = 0.08 / max(0.05, r - 0.21);
            float swirl = uReduced > 0.5 ? 0.0 : uTime * 0.28;
            float arcs = 0.5 + 0.5 * sin(theta * 5.0 + bend * 4.0 - swirl);
            float lensHalo = exp(-pow((r - 0.36) * 5.2, 2.0)) * (0.45 + 0.35 * arcs);

            // Relativistic Doppler brightening on approaching left side
            float doppler = clamp(1.0 - vUv.x * 0.65, 0.45, 1.55);

            vec3 ringCol = mix(uOuterColor, uInnerColor, 0.65) * photonRing * doppler;
            vec3 haloCol = uOuterColor * lensHalo * doppler * 0.8;
            vec3 shadow = vec3(0.01, 0.015, 0.03) * (1.0 - horizon);

            float alpha = clamp((1.0 - horizon) * 0.96 + photonRing * 0.92 + lensHalo * 0.75, 0.0, 1.0);
            alpha *= smoothstep(1.0, 0.55, r);
            vec3 lightRingCol = mix(vec3(0.09, 0.22, 0.54), vec3(0.68, 0.30, 0.08), 0.45) * (photonRing * 1.1 + lensHalo * 0.9);
            vec3 darkFinal = shadow + ringCol + haloCol;
            vec3 lightFinal = vec3(0.04, 0.06, 0.14) * (1.0 - horizon) + lightRingCol;
            vec3 col = mix(darkFinal, lightFinal, uLightMode);
            gl_FragColor = vec4(col, alpha);
          }
        `,
      }),
    [spec.diskInnerColor, spec.diskOuterColor, quality.reducedMotion],
  );

  // Volumetric Tilted Accretion Disk Shader
  const diskMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: {
          uTime: { value: 0 },
          uInnerColor: { value: new THREE.Color(spec.diskInnerColor) },
          uOuterColor: { value: new THREE.Color(spec.diskOuterColor) },
          uLightMode: { value: 0 },
          uReduced: { value: quality.reducedMotion ? 1 : 0 },
        },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          varying float vDist;
          void main() {
            vUv = uv * 2.0 - 1.0;
            vDist = length(vUv);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uTime;
          uniform vec3 uInnerColor;
          uniform vec3 uOuterColor;
          uniform float uLightMode;
          uniform float uReduced;
          varying vec2 vUv;
          varying float vDist;

          void main() {
            if (vDist < 0.31 || vDist > 1.0) discard;
            float angle = atan(vUv.y, vUv.x);
            float t = uReduced > 0.5 ? 0.0 : uTime;
            float spiral = sin(angle * 4.0 + 10.0 / max(0.25, vDist) - t * 2.1);
            float bands = 0.65 + 0.35 * spiral;
            float radialMask = smoothstep(0.31, 0.40, vDist) * smoothstep(1.0, 0.48, vDist);
            float doppler = clamp(1.0 - vUv.x * 0.55, 0.5, 1.55);

            vec3 darkCol = mix(uInnerColor, uOuterColor, smoothstep(0.34, 0.85, vDist)) * bands * doppler;
            vec3 lightCol = mix(vec3(0.08, 0.19, 0.48), vec3(0.66, 0.27, 0.08), smoothstep(0.34, 0.85, vDist)) * bands * doppler;
            vec3 col = mix(darkCol, lightCol, uLightMode);
            gl_FragColor = vec4(col, radialMask * mix(0.88, 0.94, uLightMode));
          }
        `,
      }),
    [spec.diskInnerColor, spec.diskOuterColor, quality.reducedMotion],
  );

  useEffect(() => {
    lensingMat.uniforms.uInnerColor.value.set(spec.diskInnerColor);
    lensingMat.uniforms.uOuterColor.value.set(spec.diskOuterColor);
    lensingMat.uniforms.uLightMode.value = isLight ? 1 : 0;
    diskMat.uniforms.uInnerColor.value.set(spec.diskInnerColor);
    diskMat.uniforms.uOuterColor.value.set(spec.diskOuterColor);
    diskMat.uniforms.uLightMode.value = isLight ? 1 : 0;
  }, [spec, isLight, lensingMat, diskMat]);

  useEffect(() => {
    return () => {
      lensingMat.dispose();
      diskMat.dispose();
    };
  }, [lensingMat, diskMat]);

  // Spiraling infall particle ring
  const infallCount = quality.isWeakDevice ? 150 : 300;
  const infallData = useMemo(() => {
    const radii = new Float32Array(infallCount);
    const angles = new Float32Array(infallCount);
    const speeds = new Float32Array(infallCount);
    const heights = new Float32Array(infallCount);
    const positions = new Float32Array(infallCount * 3);

    for (let i = 0; i < infallCount; i++) {
      radii[i] = 1.6 + Math.random() * 4.2;
      angles[i] = Math.random() * Math.PI * 2;
      speeds[i] = 0.7 + Math.random() * 1.1;
      heights[i] = (Math.random() - 0.5) * 0.16;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    return { radii, angles, speeds, heights, positions, geo };
  }, [infallCount]);

  useEffect(() => {
    return () => {
      infallData.geo.dispose();
    };
  }, [infallData]);

  // Probe physics state for "Drop a probe"
  const probeMeshRef = useRef<THREE.Mesh>(null);
  const probeState = useRef({
    active: false,
    finished: false,
    r: 4.5,
    angle: 0.4,
    lastEmit: 0,
  });

  useEffect(() => {
    if (probeRunId === 0) return;
    probeState.current = {
      active: true,
      finished: false,
      r: 4.6,
      angle: 0.35,
      lastEmit: 0,
    };
    onProbeUpdate({
      active: true,
      finished: false,
      dilationFactor: Math.sqrt(1 - 1 / 4.6),
      stretchFactor: 1.0,
      distanceRs: 4.6,
    });
  }, [probeRunId, onProbeUpdate]);

  const lensingPlaneRef = useRef<THREE.Mesh>(null);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    lensingMat.uniforms.uTime.value = t;
    diskMat.uniforms.uTime.value = t;

    // Keep gravitational lensing halo facing camera cleanly
    if (lensingPlaneRef.current) {
      lensingPlaneRef.current.lookAt(state.camera.position);
    }

    // Update spiraling infall particles cleanly
    if (!quality.reducedMotion) {
      const { radii, angles, speeds, heights, positions, geo } = infallData;
      for (let i = 0; i < infallCount; i++) {
        radii[i] -= dt * 0.45 * speeds[i];
        angles[i] += dt * (1.8 / Math.max(0.8, radii[i])) * speeds[i];
        if (radii[i] < 1.25) {
          radii[i] = 4.4 + Math.random() * 1.6;
          angles[i] = Math.random() * Math.PI * 2;
        }
        const r = radii[i];
        const a = angles[i];
        positions[i * 3] = Math.cos(a) * r;
        positions[i * 3 + 1] = heights[i] * (r * 0.3);
        positions[i * 3 + 2] = Math.sin(a) * r;
      }
      geo.attributes.position.needsUpdate = true;
    }

    // Update falling probe stretching & relativistic time dilation
    const ps = probeState.current;
    const probe = probeMeshRef.current;
    if (probe) {
      probe.visible = ps.active;
      if (ps.active && !ps.finished) {
        const rs = 1.25;
        const stepRate = quality.reducedMotion ? 0 : dt;
        // Slow down coordinate speed near horizon (asymptotic freeze effect!)
        const distRs = Math.max(1.015, ps.r / rs);
        const dilation = Math.sqrt(Math.max(0.015, 1 - 1 / distRs));
        ps.r -= stepRate * 1.15 * dilation;
        ps.angle += stepRate * (2.6 / Math.max(1.1, ps.r));

        const stretch = Math.min(6.2, 1 + 4.8 * Math.pow(1 / distRs, 2.2));
        const squeeze = 1 / Math.sqrt(stretch);

        probe.position.set(
          Math.cos(ps.angle) * ps.r,
          (ps.r - rs) * 0.14,
          Math.sin(ps.angle) * ps.r,
        );
        // Orient probe lengthwise toward black hole center
        probe.lookAt(0, 0, 0);
        probe.scale.set(squeeze, squeeze, stretch);

        const mat = probe.material as THREE.MeshStandardMaterial;
        const redshift = Math.min(1, (4.6 - ps.r) / (4.6 - rs * 1.04));
        mat.color.setRGB(1, 0.85 - redshift * 0.65, 0.9 - redshift * 0.85);
        mat.emissive.setRGB(
          0.95,
          0.55 - redshift * 0.45,
          0.85 - redshift * 0.8,
        );

        if (ps.r <= rs * 1.04) {
          ps.finished = true;
          onProbeUpdate({
            active: true,
            finished: true,
            dilationFactor: 0.04,
            stretchFactor: 6.2,
            distanceRs: 1.04,
          });
        } else if (t - ps.lastEmit > 0.1) {
          ps.lastEmit = t;
          onProbeUpdate({
            active: true,
            finished: false,
            dilationFactor: dilation,
            stretchFactor: stretch,
            distanceRs: distRs,
          });
        }
      }
    }
  });

  return (
    <group position={BLACK_HOLE_ORIGIN}>
      {/* Event horizon shadow core */}
      <mesh>
        <sphereGeometry args={[1.18, 32, 32]} />
        <meshBasicMaterial color="#020308" />
      </mesh>

      {/* Camera-facing gravitational lensing shader halo + photon ring */}
      <mesh ref={lensingPlaneRef}>
        <planeGeometry args={[10.2, 10.2]} />
        <primitive object={lensingMat} attach="material" />
      </mesh>

      {/* Tilted rotating accretion disk */}
      <group rotation={[0.42, 0.12, -0.22]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[9.4, 9.4]} />
          <primitive object={diskMat} attach="material" />
        </mesh>

        {/* Infalling plasma particles */}
        <points geometry={infallData.geo}>
          <pointsMaterial
            color={isLight ? "#1d458a" : spec.diskInnerColor}
            size={isLight ? 0.1 : 0.08}
            transparent
            opacity={isLight ? 0.88 : 0.78}
            depthWrite={false}
          />
        </points>

        {/* Infalling tidal probe */}
        <mesh ref={probeMeshRef} visible={false}>
          <capsuleGeometry args={[0.11, 0.28, 6, 12]} />
          <meshStandardMaterial
            color="#7dd3ff"
            emissive="#7dd3ff"
            emissiveIntensity={1.1}
          />
        </mesh>
      </group>
    </group>
  );
}
