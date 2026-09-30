"use client";

import { useRef, useState } from "react";
import { useCanvasScene, localPoint } from "./useCanvasScene";
import styles from "./Cosmos.module.css";

type Planet = {
  key: string;
  label: string;
  color: string;
  radius: number;
  orbit: number;
  speed: number;
  angle: number;
  moon?: { r: number; dist: number; speed: number; angle: number };
  ring?: boolean;
  sx: number; sy: number; sr: number; // last drawn screen position (hit-test)
};

type Belt = { orbit: number; angle: number; speed: number; r: number; bright: number };
type Comet = { angle: number; speed: number; a: number; b: number };

/** Interactive orrery: sun, 8 planets, Saturn's ring, Earth's moon,
 *  the main asteroid belt, a passing comet, and hover labels. */
export default function SolarSystem({ onSelect }: { onSelect: (key: string) => void }) {
  const hoverRef = useRef<string | null>(null);
  const [hoverLabel, setHoverLabel] = useState<string | null>(null);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;

  const planetsRef = useRef<Planet[]>(
    [
      { key: "mercury", label: "Mercury", color: "#b5a394", radius: 5, orbit: 50, speed: 0.012, angle: Math.random() * 7, sx: 0, sy: 0, sr: 0 },
      { key: "venus", label: "Venus", color: "#e8c897", radius: 7, orbit: 75, speed: 0.009, angle: Math.random() * 7, sx: 0, sy: 0, sr: 0 },
      { key: "earth", label: "Earth", color: "#5da9e8", radius: 7.5, orbit: 102, speed: 0.0075, angle: Math.random() * 7, moon: { r: 2, dist: 14, speed: 0.05, angle: 0 }, sx: 0, sy: 0, sr: 0 },
      { key: "mars", label: "Mars", color: "#d96b4a", radius: 6, orbit: 128, speed: 0.006, angle: Math.random() * 7, sx: 0, sy: 0, sr: 0 },
      { key: "jupiter", label: "Jupiter", color: "#e0b88f", radius: 16, orbit: 178, speed: 0.0032, angle: Math.random() * 7, sx: 0, sy: 0, sr: 0 },
      { key: "saturn", label: "Saturn", color: "#e8d4a0", radius: 13, orbit: 224, speed: 0.0024, angle: Math.random() * 7, ring: true, sx: 0, sy: 0, sr: 0 },
      { key: "uranus", label: "Uranus", color: "#9fdce0", radius: 10, orbit: 262, speed: 0.0018, angle: Math.random() * 7, sx: 0, sy: 0, sr: 0 },
      { key: "neptune", label: "Neptune", color: "#5e7ce8", radius: 10, orbit: 294, speed: 0.0014, angle: Math.random() * 7, sx: 0, sy: 0, sr: 0 },
    ],
  );
  const beltRef = useRef<Belt[]>(
    Array.from({ length: 90 }, (_, i) => ({
      orbit: 148 + Math.random() * 14,
      angle: (i / 90) * Math.PI * 2 + Math.random() * 0.3,
      speed: 0.002 + Math.random() * 0.0012,
      r: Math.random() * 1.1 + 0.4,
      bright: Math.random() * 0.35 + 0.15,
    })),
  );
  const cometRef = useRef<Comet>({ angle: Math.PI * 0.7, speed: 0.0035, a: 250, b: 120 });

  const { canvasRef, visible } = useCanvasScene((ctx, t, w, h) => {
    const planets = planetsRef.current;
    const cx = w / 2;
    const cy = h / 2;
    const scale = Math.min(w, h) / 640;
    const hover = hoverRef.current;

    // sun with breathing corona
    const sunR = 22 * scale;
    const breathe = 1 + Math.sin(t * 0.0012) * 0.06;
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, sunR * 2.3 * breathe);
    grad.addColorStop(0, "rgba(255,220,140,1)");
    grad.addColorStop(0.5, "rgba(255,160,80,0.5)");
    grad.addColorStop(1, "rgba(255,160,80,0)");
    ctx.beginPath();
    ctx.arc(cx, cy, sunR * 2.3 * breathe, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy, sunR, 0, Math.PI * 2);
    ctx.fillStyle = "#ffd98a";
    ctx.fill();

    // asteroid belt (between Mars and Jupiter)
    for (const a of beltRef.current) {
      a.angle += a.speed * 0.4;
      const x = cx + Math.cos(a.angle) * a.orbit * scale;
      const y = cy + Math.sin(a.angle) * a.orbit * scale * 0.55;
      ctx.beginPath();
      ctx.arc(x, y, a.r * scale, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(200,195,185,${a.bright})`;
      ctx.fill();
    }

    // comet on a wide elliptical sweep, tail pointing away from the sun
    const comet = cometRef.current;
    comet.angle += comet.speed * 0.5;
    const cox = cx + Math.cos(comet.angle) * comet.a * scale;
    const coy = cy + Math.sin(comet.angle) * comet.b * scale * 0.55;
    const away = Math.atan2(coy - cy, cox - cx);
    const tailG = ctx.createLinearGradient(
      cox, coy, cox - Math.cos(away) * 46 * scale, coy - Math.sin(away) * 46 * scale,
    );
    tailG.addColorStop(0, "rgba(160,220,255,0.8)");
    tailG.addColorStop(1, "rgba(160,220,255,0)");
    ctx.strokeStyle = tailG;
    ctx.lineWidth = 2.4 * scale;
    ctx.beginPath();
    ctx.moveTo(cox, coy);
    ctx.lineTo(cox - Math.cos(away) * 46 * scale, coy - Math.sin(away) * 46 * scale);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cox, coy, 2.6 * scale, 0, Math.PI * 2);
    ctx.fillStyle = "#cfeaff";
    ctx.fill();

    // planets
    for (const p of planets) {
      p.angle += p.speed;
      const orbitR = p.orbit * scale;
      const x = cx + Math.cos(p.angle) * orbitR;
      const y = cy + Math.sin(p.angle) * orbitR * 0.55;

      ctx.beginPath();
      ctx.ellipse(cx, cy, orbitR, orbitR * 0.55, 0, 0, Math.PI * 2);
      ctx.strokeStyle = hover === p.key ? "rgba(255,255,255,0.16)" : "rgba(255,255,255,0.06)";
      ctx.lineWidth = 1;
      ctx.stroke();

      const r = p.radius * scale * (hover === p.key ? 1.3 : 1);

      if (p.ring) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(-0.3);
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 2.1, r * 0.7, 0, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(232,212,160,0.6)";
        ctx.lineWidth = 2 * scale;
        ctx.stroke();
        ctx.restore();
      }

      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.fill();

      // soft atmosphere glow on hover
      if (hover === p.key) {
        const g = ctx.createRadialGradient(x, y, r * 0.6, x, y, r + 10);
        g.addColorStop(0, "rgba(255,255,255,0.25)");
        g.addColorStop(1, "rgba(255,255,255,0)");
        ctx.beginPath();
        ctx.arc(x, y, r + 10, 0, Math.PI * 2);
        ctx.fillStyle = g;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x, y, r + 6, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(255,255,255,0.5)";
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.font = `${12 + 2 * scale}px ui-sans-serif, system-ui, sans-serif`;
        ctx.textAlign = "center";
        ctx.fillStyle = "rgba(232,234,240,0.95)";
        ctx.fillText(p.label, x, y - r - 14);
      }

      if (p.moon) {
        p.moon.angle += p.moon.speed;
        const mx = x + Math.cos(p.moon.angle) * p.moon.dist * scale;
        const my = y + Math.sin(p.moon.angle) * p.moon.dist * scale * 0.55;
        ctx.beginPath();
        ctx.arc(mx, my, p.moon.r * scale, 0, Math.PI * 2);
        ctx.fillStyle = "#cfd2da";
        ctx.fill();
      }

      p.sx = x; p.sy = y; p.sr = r;
    }
  });

  const hit = (canvas: HTMLCanvasElement, e: { clientX: number; clientY: number }) => {
    const { x, y } = localPoint(canvas, e);
    for (const p of planetsRef.current) {
      const dx = x - p.sx, dy = y - p.sy;
      if (Math.sqrt(dx * dx + dy * dy) <= Math.max(p.sr, 6) + 8) return p;
    }
    return null;
  };

  return (
    <div className={`${styles.sceneWrap} ${visible ? styles.visible : ""}`}>
      <canvas
        ref={canvasRef}
        aria-label="Solar system — click a planet for details"
        role="img"
        onPointerMove={(e) => {
          const p = hit(e.currentTarget, e);
          hoverRef.current = p?.key ?? null;
          const label = p?.label ?? null;
          if (label !== hoverLabel) setHoverLabel(label);
          e.currentTarget.style.cursor = p ? "pointer" : "default";
        }}
        onPointerLeave={() => {
          hoverRef.current = null;
          setHoverLabel(null);
        }}
        onClick={(e) => {
          const p = hit(e.currentTarget, e);
          if (p) onSelectRef.current(p.key);
        }}
      />
      <div className={styles.sceneHint}>
        {hoverLabel ? hoverLabel : "click a planet"}
      </div>
    </div>
  );
}
