"use client";

import { useRef } from "react";
import { useCanvasScene, localPoint } from "./useCanvasScene";
import styles from "./Cosmos.module.css";

type Galaxy = {
  key: string;
  label: string;
  xRatio: number;
  yRatio: number;
  r: number;
  color: string;
  rotSpeed: number;
  arms: number;
  tilt: number;
  sx: number; sy: number; sr: number;
};

/** Spiral galaxies drawn as star particles along logarithmic arms,
 *  with a soft halo, twinkling stars and a bright core. */
export default function Galaxies({ onSelect }: { onSelect: (key: string) => void }) {
  const hoverRef = useRef<string | null>(null);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;

  const galaxiesRef = useRef<Galaxy[]>([
    { key: "milkyWay", label: "Milky Way", xRatio: 0.25, yRatio: 0.5, r: 90, color: "#7dd3ff", rotSpeed: 0.0003, arms: 4, tilt: -0.25, sx: 0, sy: 0, sr: 0 },
    { key: "andromeda", label: "Andromeda", xRatio: 0.62, yRatio: 0.32, r: 110, color: "#c08aff", rotSpeed: 0.00022, arms: 2, tilt: 0.18, sx: 0, sy: 0, sr: 0 },
    { key: "whirlpool", label: "Whirlpool", xRatio: 0.78, yRatio: 0.68, r: 65, color: "#ffb37d", rotSpeed: 0.00038, arms: 3, tilt: -0.1, sx: 0, sy: 0, sr: 0 },
  ]);

  const { canvasRef, visible } = useCanvasScene((ctx, t, w, h) => {
    const scaleFactor = Math.min(w, h) / 600;
    const hover = hoverRef.current;

    galaxiesRef.current.forEach((g) => {
      const x = g.xRatio * w;
      const y = g.yRatio * h;
      const r = g.r * scaleFactor;
      const isHover = hover === g.key;
      const scale = isHover ? 1.1 : 1;
      const rot = t * g.rotSpeed;

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(g.tilt);

      // faint halo
      const halo = ctx.createRadialGradient(0, 0, r * 0.3, 0, 0, r * 1.25 * scale);
      halo.addColorStop(0, g.color + "22");
      halo.addColorStop(1, g.color + "00");
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.25 * scale, 0, Math.PI * 2);
      ctx.fillStyle = halo;
      ctx.fill();

      // core glow, gently pulsing
      const pulse = 1 + Math.sin(t * 0.001 + g.r) * 0.08;
      const coreGlow = ctx.createRadialGradient(0, 0, 0, 0, 0, r * scale * pulse);
      coreGlow.addColorStop(0, g.color + "cc");
      coreGlow.addColorStop(0.15, g.color + "55");
      coreGlow.addColorStop(1, g.color + "00");
      ctx.beginPath();
      ctx.arc(0, 0, r * scale * pulse, 0, Math.PI * 2);
      ctx.fillStyle = coreGlow;
      ctx.fill();

      // spiral arms as twinkling star particles
      for (let arm = 0; arm < g.arms; arm++) {
        const armOffset = (Math.PI * 2 / g.arms) * arm;
        for (let i = 0; i < 70; i++) {
          const tt = i / 70;
          const ang = armOffset + tt * Math.PI * 2.2 + rot;
          const rad = tt * r * scale;
          const px = Math.cos(ang) * rad;
          const py = Math.sin(ang) * rad * 0.55;
          const twinkle = 0.75 + Math.sin(t * 0.004 + i * 1.7 + arm) * 0.25;
          const alpha = Math.min(1, ((1 - tt) * 0.8 + 0.1) * twinkle);
          ctx.beginPath();
          ctx.arc(px, py, (1.6 + (i % 3) * 0.35) * scale, 0, Math.PI * 2);
          ctx.fillStyle = g.color + Math.floor(alpha * 255).toString(16).padStart(2, "0");
          ctx.fill();
        }
      }

      // bright core
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.12 * scale * pulse, 0, Math.PI * 2);
      ctx.fillStyle = "#fff";
      ctx.fill();

      ctx.restore();

      if (isHover) {
        ctx.beginPath();
        ctx.ellipse(x, y, r * 1.2, r * 0.75, g.tilt, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(255,255,255,0.35)";
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.font = "13px ui-sans-serif, system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = "rgba(232,234,240,0.95)";
        ctx.fillText(g.label, x, y - r * 0.85);
      }

      g.sx = x; g.sy = y; g.sr = r * 1.15;
    });
  });

  const hit = (canvas: HTMLCanvasElement, e: { clientX: number; clientY: number }) => {
    const { x, y } = localPoint(canvas, e);
    for (const g of galaxiesRef.current) {
      const dx = x - g.sx, dy = y - g.sy;
      if (Math.sqrt(dx * dx + dy * dy) <= g.sr) return g;
    }
    return null;
  };

  return (
    <div className={`${styles.sceneWrap} ${visible ? styles.visible : ""}`}>
      <canvas
        ref={canvasRef}
        aria-label="Galaxies — click one for details"
        role="img"
        onPointerMove={(e) => {
          const g = hit(e.currentTarget, e);
          hoverRef.current = g?.key ?? null;
          e.currentTarget.style.cursor = g ? "pointer" : "default";
        }}
        onPointerLeave={() => { hoverRef.current = null; }}
        onClick={(e) => {
          const g = hit(e.currentTarget, e);
          if (g) onSelectRef.current(g.key);
        }}
      />
      <div className={styles.sceneHint}>click a galaxy</div>
    </div>
  );
}
