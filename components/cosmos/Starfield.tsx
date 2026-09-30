"use client";

import { useEffect, useRef } from "react";
import styles from "./Cosmos.module.css";

type Star = {
  x: number; y: number; r: number;
  layer: number;            // 0 far … 2 near — drives parallax depth
  baseAlpha: number; twinkleSpeed: number; phase: number;
};
type Meteor = { x: number; y: number; vx: number; vy: number; life: number };

/**
 * Fixed full-viewport starfield: three parallax depth layers that drift
 * with the pointer, subtle nebula wisps, and the occasional shooting star.
 */
export default function Starfield() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let stars: Star[] = [];
    let meteors: Meteor[] = [];
    let w = 0;
    let h = 0;
    let dpr = 1;
    let raf = 0;
    let nextMeteor = 2500;

    const nebulas = [
      { x: 0.18, y: 0.3, r: 0.42, color: "96,120,255", a: 0.05, drift: 0.00002 },
      { x: 0.82, y: 0.62, r: 0.36, color: "192,110,255", a: 0.045, drift: -0.000016 },
      { x: 0.55, y: 0.15, r: 0.3, color: "255,157,108", a: 0.03, drift: 0.000013 },
    ];

    const init = () => {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = rect.width;
      h = rect.height;
      canvas.width = Math.max(1, Math.round(w * dpr));
      canvas.height = Math.max(1, Math.round(h * dpr));
      stars = [];
      const count = Math.floor((w * h) / 3800);
      for (let i = 0; i < count; i++) {
        const layer = i % 3;
        stars.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r: (Math.random() * 1.4 + 0.3) * (0.7 + layer * 0.25),
          layer,
          baseAlpha: Math.random() * 0.6 + 0.2,
          twinkleSpeed: Math.random() * 0.02 + 0.005,
          phase: Math.random() * Math.PI * 2,
        });
      }
    };

    let mx = w / 2, my = h / 2;
    const onMouse = (e: MouseEvent) => { mx = e.clientX; my = e.clientY; };

    const frame = (t: number) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // nebula wisps — barely-there colored fog, slowly drifting
      for (const n of nebulas) {
        const nx = (n.x + Math.sin(t * n.drift) * 0.03) * w;
        const ny = (n.y + Math.cos(t * n.drift) * 0.02) * h;
        const nr = n.r * Math.max(w, h);
        const g = ctx.createRadialGradient(nx, ny, 0, nx, ny, nr);
        g.addColorStop(0, `rgba(${n.color},${n.a})`);
        g.addColorStop(1, `rgba(${n.color},0)`);
        ctx.fillStyle = g;
        ctx.fillRect(nx - nr, ny - nr, nr * 2, nr * 2);
      }

      // stars — layered parallax follows the pointer
      const px = (mx - w / 2) / w;
      const py = (my - h / 2) / h;
      for (const s of stars) {
        const alpha = reduced
          ? s.baseAlpha
          : s.baseAlpha + Math.sin(t * s.twinkleSpeed + s.phase) * 0.25;
        const depth = 0.006 + s.layer * 0.007;
        ctx.beginPath();
        ctx.arc(s.x + px * depth * 100 * (s.layer + 1), s.y + py * depth * 100 * (s.layer + 1), s.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,255,${Math.max(0, alpha)})`;
        ctx.fill();
      }

      // shooting stars every few seconds
      if (!reduced) {
        if (t > nextMeteor) {
          nextMeteor = t + 3500 + Math.random() * 4500;
          const fromLeft = Math.random() > 0.5;
          meteors.push({
            x: fromLeft ? -40 : w + 40,
            y: Math.random() * h * 0.5,
            vx: (fromLeft ? 1 : -1) * (6 + Math.random() * 4),
            vy: 2 + Math.random() * 2,
            life: 1,
          });
        }
        meteors = meteors.filter((m) => m.life > 0);
        for (const m of meteors) {
          m.x += m.vx;
          m.y += m.vy;
          m.life -= 0.012;
          const tail = 14;
          const g = ctx.createLinearGradient(m.x, m.y, m.x - m.vx * tail, m.y - m.vy * tail);
          g.addColorStop(0, `rgba(255,255,255,${0.8 * m.life})`);
          g.addColorStop(1, "rgba(255,255,255,0)");
          ctx.strokeStyle = g;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(m.x, m.y);
          ctx.lineTo(m.x - m.vx * tail, m.y - m.vy * tail);
          ctx.stroke();
        }
      }

      raf = requestAnimationFrame(frame);
    };

    init();
    if (reduced) {
      // one static, fully-composed frame
      requestAnimationFrame((t) => {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);
        for (const s of stars) {
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255,255,255,${s.baseAlpha})`;
          ctx.fill();
        }
      });
    } else {
      window.addEventListener("mousemove", onMouse);
      window.addEventListener("resize", init);
      raf = requestAnimationFrame(frame);
    }

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("mousemove", onMouse);
      window.removeEventListener("resize", init);
    };
  }, []);

  return <canvas ref={ref} className={styles.starfield} aria-hidden />;
}
