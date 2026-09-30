"use client";

import { useRef } from "react";
import { useCanvasScene, localPoint } from "./useCanvasScene";
import styles from "./Cosmos.module.css";

type Hole = {
  key: string;
  xRatio: number;
  yRatio: number;
  r: number;
  diskColor: string;
  label: string;
  sx: number; sy: number; sr: number;
};
type Infall = { hole: number; angle: number; dist: number; speed: number; size: number };

/** Three black holes with rotating accretion disks, a bright photon ring
 *  (the lensed light ring real images show), and matter spiralling in. */
export default function BlackHoles({ onSelect }: { onSelect: (key: string) => void }) {
  const hoverRef = useRef<string | null>(null);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;

  const holesRef = useRef<Hole[]>([
    { key: "sagA", label: "Sagittarius A*", xRatio: 0.22, yRatio: 0.5, r: 28, diskColor: "#c08aff", sx: 0, sy: 0, sr: 0 },
    { key: "cygnusX1", label: "Cygnus X-1", xRatio: 0.52, yRatio: 0.35, r: 18, diskColor: "#7dd3ff", sx: 0, sy: 0, sr: 0 },
    { key: "tonATM", label: "TON 618", xRatio: 0.78, yRatio: 0.62, r: 40, diskColor: "#ff9d6c", sx: 0, sy: 0, sr: 0 },
  ]);
  const infallRef = useRef<Infall[]>(
    Array.from({ length: 42 }, (_, i) => ({
      hole: i % 3,
      angle: Math.random() * Math.PI * 2,
      dist: 2.2 + Math.random() * 1.4,
      speed: 0.004 + Math.random() * 0.008,
      size: Math.random() * 1.6 + 0.6,
    })),
  );

  const { canvasRef, visible } = useCanvasScene((ctx, t, w, h) => {
    // faint background stars for depth
    ctx.fillStyle = "rgba(255,255,255,0.5)";
    for (let i = 0; i < 40; i++) {
      ctx.fillRect((i * 137) % w, (i * 89) % h, 1, 1);
    }

    const holes = holesRef.current;
    const hover = hoverRef.current;

    holes.forEach((b, hi) => {
      const x = b.xRatio * w;
      const y = b.yRatio * h;
      const isHover = hover === b.key;
      const r = b.r * (isHover ? 1.15 : 1) * (Math.min(w, h) / 600 + 0.35);

      // matter spiralling in — particles decay toward the horizon and respawn
      for (const p of infallRef.current) {
        if (p.hole !== hi) continue;
        p.angle += p.speed * (3 - p.dist * 0.6);
        p.dist -= 0.006;
        if (p.dist < 1) { p.dist = 2.2 + Math.random() * 1.4; p.angle = Math.random() * Math.PI * 2; }
        const px = x + Math.cos(p.angle) * r * p.dist;
        const py = y + Math.sin(p.angle) * r * p.dist * 0.32;
        const alpha = Math.max(0, 0.7 - (p.dist - 1) * 0.3);
        ctx.beginPath();
        ctx.arc(px, py, p.size, 0, Math.PI * 2);
        ctx.fillStyle = b.diskColor + Math.floor(alpha * 200).toString(16).padStart(2, "0");
        ctx.fill();
      }

      // rotating accretion disk
      const diskR = r * 2.6;
      for (let i = 0; i < 3; i++) {
        const rot = t * 0.0008 * (i + 1) * (i % 2 === 0 ? 1 : -1);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot);
        ctx.beginPath();
        ctx.ellipse(0, 0, diskR - i * 6, (diskR - i * 6) * 0.32, 0, 0, Math.PI * 2);
        ctx.strokeStyle = b.diskColor + (i === 0 ? "cc" : i === 1 ? "88" : "44");
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.restore();
      }

      // gravitational glow
      const glow = ctx.createRadialGradient(x, y, r * 0.8, x, y, r * 3);
      glow.addColorStop(0, "rgba(0,0,0,1)");
      glow.addColorStop(0.4, "rgba(0,0,0,0.9)");
      glow.addColorStop(1, b.diskColor + "00");
      ctx.beginPath();
      ctx.arc(x, y, r * 3, 0, Math.PI * 2);
      ctx.fillStyle = glow;
      ctx.fill();

      // event horizon
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = "#000";
      ctx.fill();

      // photon ring — thin lensed light just outside the horizon
      ctx.beginPath();
      ctx.arc(x, y, r * 1.12, 0, Math.PI * 2);
      ctx.strokeStyle = isHover ? "rgba(255,255,255,0.95)" : "rgba(255,240,220,0.7)";
      ctx.lineWidth = isHover ? 2.2 : 1.4;
      ctx.stroke();

      if (isHover) {
        ctx.beginPath();
        ctx.arc(x, y, r + 14, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(255,255,255,0.4)";
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.font = "13px ui-sans-serif, system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = "rgba(232,234,240,0.95)";
        ctx.fillText(b.label, x, y - r * 2.9);
      }

      b.sx = x; b.sy = y; b.sr = r * 2.6;
    });
  });

  const hit = (canvas: HTMLCanvasElement, e: { clientX: number; clientY: number }) => {
    const { x, y } = localPoint(canvas, e);
    for (const b of holesRef.current) {
      const dx = x - b.sx, dy = y - b.sy;
      if (Math.sqrt(dx * dx + dy * dy) <= b.sr) return b;
    }
    return null;
  };

  return (
    <div className={`${styles.sceneWrap} ${visible ? styles.visible : ""}`}>
      <canvas
        ref={canvasRef}
        aria-label="Black holes — click one for details"
        role="img"
        onPointerMove={(e) => {
          const b = hit(e.currentTarget, e);
          hoverRef.current = b?.key ?? null;
          e.currentTarget.style.cursor = b ? "pointer" : "default";
        }}
        onPointerLeave={() => { hoverRef.current = null; }}
        onClick={(e) => {
          const b = hit(e.currentTarget, e);
          if (b) onSelectRef.current(b.key);
        }}
      />
      <div className={styles.sceneHint}>click a black hole</div>
    </div>
  );
}
