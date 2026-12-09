"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { QualityTier } from "./deviceTier";

/**
 * Generates target particle coordinates sampled from "VIDYA × SPACE" text
 * using an offscreen 2D canvas, paired with scattered orbital start vectors.
 */
function buildTitlePointCloud(step: number, compact: boolean) {
  if (typeof document === "undefined") {
    return {
      targets: new Float32Array(0),
      scattered: new Float32Array(0),
      seeds: new Float32Array(0),
      count: 0,
    };
  }

  const canvas = document.createElement("canvas");
  canvas.width = compact ? 520 : 920;
  canvas.height = compact ? 220 : 180;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return {
      targets: new Float32Array(0),
      scattered: new Float32Array(0),
      seeds: new Float32Array(0),
      count: 0,
    };
  }

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  if (compact) {
    ctx.font = "800 76px system-ui, -apple-system, sans-serif";
    ctx.fillText("VIDYA", canvas.width / 2, canvas.height * 0.34);
    ctx.font = "700 44px system-ui, -apple-system, sans-serif";
    ctx.fillText("× SPACE", canvas.width / 2, canvas.height * 0.72);
  } else {
    ctx.font = "800 84px system-ui, -apple-system, sans-serif";
    ctx.fillText("VIDYA × SPACE", canvas.width / 2, canvas.height / 2);
  }

  const img = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  const pts: number[] = [];
  const scaleX = compact ? 0.0155 : 0.0135;
  const scaleY = compact ? 0.0155 : 0.0135;

  for (let y = 0; y < canvas.height; y += step) {
    for (let x = 0; x < canvas.width; x += step) {
      const alpha = img[(y * canvas.width + x) * 4 + 3];
      if (alpha > 110) {
        const tx = (x - canvas.width / 2) * scaleX;
        const ty = -(y - canvas.height / 2) * scaleY + 0.95;
        const tz = (Math.random() - 0.5) * 0.28;
        pts.push(tx, ty, tz);
      }
    }
  }

  const count = pts.length / 3;
  const targets = new Float32Array(pts);
  const scattered = new Float32Array(pts.length);
  const seeds = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const radius = 5 + Math.random() * 14;
    scattered[i * 3] = pts[i * 3] + Math.cos(angle) * radius;
    scattered[i * 3 + 1] = pts[i * 3 + 1] + (Math.random() - 0.5) * 9;
    scattered[i * 3 + 2] = pts[i * 3 + 2] + 4 + Math.random() * 14;
    seeds[i] = Math.random();
  }

  return { targets, scattered, seeds, count };
}

type MeteorData = {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  life: number;
  cooldown: number;
};

export default function HeroStage3D({
  quality,
  isLight,
  scrollProgressRef,
  pointerRef,
}: {
  quality: QualityTier;
  isLight: boolean;
  scrollProgressRef: React.MutableRefObject<number>;
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
}) {
  const { size, viewport } = useThree();
  const compact = size.width < 640;

  // Parallax starfield layers (3 distinct depth strata)
  const starsGeo = useMemo(() => {
    const total = quality.starCount;
    const pos = new Float32Array(total * 3);
    const depths = new Float32Array(total);
    const phases = new Float32Array(total);
    const tints = new Float32Array(total);

    for (let i = 0; i < total; i++) {
      const layer = i % 3;
      const spreadX = 90 + layer * 25;
      const spreadY = 65 + layer * 20;
      pos[i * 3] = (Math.random() - 0.5) * spreadX;
      pos[i * 3 + 1] = (Math.random() - 0.5) * spreadY;
      // Distributed across full voyage depth (-200..+12)
      pos[i * 3 + 2] = 12 - Math.random() * 212;
      depths[i] = 0.4 + layer * 0.7;
      phases[i] = Math.random() * Math.PI * 2;
      tints[i] = Math.random();
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("aDepth", new THREE.BufferAttribute(depths, 1));
    geo.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));
    geo.setAttribute("aTint", new THREE.BufferAttribute(tints, 1));
    return geo;
  }, [quality.starCount]);

  const starMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: {
          uTime: { value: 0 },
          uPointer: { value: new THREE.Vector2(0, 0) },
          uLightMode: { value: isLight ? 1 : 0 },
          uPixelRatio: { value: quality.dpr[1] },
          uReduced: { value: quality.reducedMotion ? 1 : 0 },
        },
        vertexShader: /* glsl */ `
          attribute float aDepth;
          attribute float aPhase;
          attribute float aTint;
          uniform float uTime;
          uniform vec2 uPointer;
          uniform float uPixelRatio;
          uniform float uReduced;
          varying float vAlpha;
          varying float vTint;

          void main() {
            vec3 p = position;
            p.x += uPointer.x * aDepth * 1.15;
            p.y += uPointer.y * aDepth * 0.85;
            vec4 mv = modelViewMatrix * vec4(p, 1.0);
            float twinkle = uReduced > 0.5 ? 0.82 : (0.58 + 0.42 * sin(uTime * (0.9 + aDepth * 0.4) + aPhase));
            vAlpha = twinkle;
            vTint = aTint;
            float size = (1.6 + aDepth * 1.45) * uPixelRatio;
            gl_PointSize = clamp(size * (32.0 / max(10.0, -mv.z)), 1.2, 8.5);
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uLightMode;
          varying float vAlpha;
          varying float vTint;

          void main() {
            vec2 d = gl_PointCoord - vec2(0.5);
            float dist = length(d);
            if (dist > 0.5) discard;
            float soft = smoothstep(0.5, 0.05, dist);

            vec3 darkWarm = mix(vec3(0.75, 0.84, 1.0), vec3(1.0, 0.78, 0.56), smoothstep(0.65, 1.0, vTint));
            vec3 lightInk = mix(vec3(0.11, 0.21, 0.42), vec3(0.45, 0.28, 0.16), smoothstep(0.7, 1.0, vTint));
            vec3 col = mix(darkWarm, lightInk, uLightMode);
            float baseOp = mix(0.92, 0.62, uLightMode);
            gl_FragColor = vec4(col, soft * vAlpha * baseOp);
          }
        `,
      }),
    [isLight, quality.dpr, quality.reducedMotion],
  );

  useEffect(() => {
    starMaterial.uniforms.uLightMode.value = isLight ? 1 : 0;
  }, [isLight, starMaterial]);

  // 3D Particle Title geometry & shader
  const titleCloud = useMemo(
    () => buildTitlePointCloud(quality.titleStep, compact),
    [quality.titleStep, compact],
  );

  const titleGeo = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute(
      "position",
      new THREE.BufferAttribute(titleCloud.targets, 3),
    );
    geo.setAttribute(
      "aScatter",
      new THREE.BufferAttribute(titleCloud.scattered, 3),
    );
    geo.setAttribute("aSeed", new THREE.BufferAttribute(titleCloud.seeds, 1));
    return geo;
  }, [titleCloud]);

  const titleMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: {
          uAssemble: { value: quality.reducedMotion ? 1 : 0 },
          uDisperse: { value: 0 },
          uTime: { value: 0 },
          uLightMode: { value: isLight ? 1 : 0 },
          uPixelRatio: { value: quality.dpr[1] },
          uReduced: { value: quality.reducedMotion ? 1 : 0 },
        },
        vertexShader: /* glsl */ `
          attribute vec3 aScatter;
          attribute float aSeed;
          uniform float uAssemble;
          uniform float uDisperse;
          uniform float uTime;
          uniform float uPixelRatio;
          uniform float uReduced;
          varying float vSeed;
          varying float vFade;

          void main() {
            float ease = clamp((uAssemble - aSeed * 0.25) / 0.75, 0.0, 1.0);
            ease = ease * ease * (3.0 - 2.0 * ease);
            vec3 assembled = mix(aScatter, position, ease);

            // Drift gently once assembled, and fly outward smoothly on scroll
            float drift = uReduced > 0.5 ? 0.0 : sin(uTime * 1.1 + aSeed * 6.28) * 0.03;
            vec3 outVec = normalize(position + vec3(0.0, 0.0, 0.5)) * (uDisperse * (6.0 + aSeed * 12.0));
            vec3 finalPos = assembled + vec3(0.0, drift, 0.0) + outVec;

            vec4 mv = modelViewMatrix * vec4(finalPos, 1.0);
            vSeed = aSeed;
            vFade = (1.0 - smoothstep(0.05, 0.85, uDisperse)) * smoothstep(0.05, 0.6, ease);
            gl_PointSize = clamp((2.6 + aSeed * 1.4) * uPixelRatio * (16.0 / max(4.0, -mv.z)), 1.5, 6.0);
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uLightMode;
          varying float vSeed;
          varying float vFade;

          void main() {
            float d = length(gl_PointCoord - vec2(0.5));
            if (d > 0.5) discard;
            float soft = smoothstep(0.5, 0.08, d);
            vec3 darkPalette = mix(vec3(0.95, 0.97, 1.0), mix(vec3(0.49, 0.83, 1.0), vec3(1.0, 0.70, 0.49), vSeed), 0.45);
            vec3 lightPalette = mix(vec3(0.08, 0.11, 0.20), mix(vec3(0.11, 0.36, 0.66), vec3(0.72, 0.38, 0.11), vSeed), 0.42);
            vec3 col = mix(darkPalette, lightPalette, uLightMode);
            gl_FragColor = vec4(col, soft * vFade);
          }
        `,
      }),
    [isLight, quality.dpr, quality.reducedMotion],
  );

  useEffect(() => {
    titleMat.uniforms.uLightMode.value = isLight ? 1 : 0;
  }, [isLight, titleMat]);

  useEffect(() => {
    return () => {
      starsGeo.dispose();
      starMaterial.dispose();
      titleGeo.dispose();
      titleMat.dispose();
    };
  }, [starsGeo, starMaterial, titleGeo, titleMat]);

  // 3D Shooting stars (2 reusable streaked meteors)
  const meteorRefs = useRef<(THREE.Mesh | null)[]>([]);
  const meteorStates = useRef<MeteorData[]>([
    { x: -12, y: 5, z: -6, vx: 14, vy: -4.2, life: 0, cooldown: 1.4 },
    { x: 14, y: 6, z: -12, vx: -15, vy: -3.5, life: 0, cooldown: 4.1 },
  ]);

  const assembleRef = useRef(quality.reducedMotion ? 1 : 0);
  const titleGroupRef = useRef<THREE.Group>(null);
  const smoothPointer = useRef({ x: 0, y: 0 });

  // Scale title to comfortably fit viewport width with safe horizontal margins
  const titleScale = useMemo(() => {
    const visibleWidth = viewport.width;
    return compact
      ? Math.min(0.88, Math.max(0.54, visibleWidth / 8.4))
      : Math.min(1.02, Math.max(0.68, visibleWidth / 13.8));
  }, [compact, viewport.width]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;

    smoothPointer.current.x +=
      (pointerRef.current.x - smoothPointer.current.x) * Math.min(1, dt * 4);
    smoothPointer.current.y +=
      (pointerRef.current.y - smoothPointer.current.y) * Math.min(1, dt * 4);

    starMaterial.uniforms.uTime.value = t;
    starMaterial.uniforms.uPointer.value.set(
      smoothPointer.current.x,
      smoothPointer.current.y,
    );

    if (!quality.reducedMotion && assembleRef.current < 1) {
      assembleRef.current = Math.min(1, assembleRef.current + dt * 0.65);
    }

    const p = scrollProgressRef.current;
    const disperse = Math.max(0, Math.min(1, (p - 0.01) / 0.14));

    titleMat.uniforms.uTime.value = t;
    titleMat.uniforms.uAssemble.value = assembleRef.current;
    titleMat.uniforms.uDisperse.value = disperse;

    if (titleGroupRef.current && !quality.reducedMotion) {
      titleGroupRef.current.rotation.y = smoothPointer.current.x * 0.06;
      titleGroupRef.current.rotation.x = -smoothPointer.current.y * 0.04;
    }

    // Animate periodic shooting stars
    if (!quality.reducedMotion) {
      meteorStates.current.forEach((m, idx) => {
        const mesh = meteorRefs.current[idx];
        if (!mesh) return;
        if (m.life <= 0) {
          m.cooldown -= dt;
          mesh.visible = false;
          if (m.cooldown <= 0) {
            const fromLeft = Math.random() > 0.5;
            m.x = fromLeft ? -11 : 11;
            m.y = 2.5 + Math.random() * 4.5;
            m.z = -5 - Math.random() * 10;
            m.vx = (fromLeft ? 1 : -1) * (13 + Math.random() * 6);
            m.vy = -(2.5 + Math.random() * 2.5);
            m.life = 1;
            m.cooldown = 3.5 + Math.random() * 4.5;
            mesh.visible = true;
          }
        } else {
          m.x += m.vx * dt;
          m.y += m.vy * dt;
          m.life -= dt * 1.15;
          mesh.position.set(m.x, m.y, m.z);
          mesh.rotation.z = Math.atan2(m.vy, m.vx);
          const mat = mesh.material as THREE.MeshBasicMaterial;
          mat.opacity = Math.max(0, m.life * (isLight ? 0.55 : 0.85));
        }
      });
    }
  });

  return (
    <>
      <points geometry={starsGeo} material={starMaterial} frustumCulled={false} />

      {/* Periodic 3D shooting star streaks */}
      {[0, 1].map((idx) => (
        <mesh
          key={idx}
          ref={(el) => {
            meteorRefs.current[idx] = el;
          }}
          visible={false}
        >
          <planeGeometry args={[1.9, 0.035]} />
          <meshBasicMaterial
            color={isLight ? "#1d5ca8" : "#dce9ff"}
            transparent
            opacity={0}
          />
        </mesh>
      ))}

      {/* Particle-forming "VIDYA × SPACE" Hero Constellation */}
      {titleCloud.count > 0 && (
        <group ref={titleGroupRef} position={[0, 0.72, 2.2]} scale={titleScale}>
          <points geometry={titleGeo} material={titleMat} />
        </group>
      )}
    </>
  );
}
