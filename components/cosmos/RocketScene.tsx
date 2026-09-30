"use client";

import { useEffect, useRef } from "react";
import { useCanvasScene } from "./useCanvasScene";
import styles from "./Cosmos.module.css";

type Warp = { x: number; y: number; len: number; speed: number };
type Spark = { x: number; y: number; vx: number; vy: number; life: number; size: number };

/** Looping rocket launch with an exhaust particle plume and
 *  warp-style star streaks that intensify as it accelerates. */
export default function RocketScene() {
  const startedRef = useRef(false);
  const starsRef = useRef(
    Array.from({ length: 90 }, () => ({
      x: Math.random(), y: Math.random(), r: Math.random() * 1.2 + 0.3,
    })),
  );
  const warpRef = useRef<Warp[]>([]);
  const sparksRef = useRef<Spark[]>([]);

  const { canvasRef, visible } = useCanvasScene((ctx, t, w, h) => {
    const stars = starsRef.current;

    // launch state persists across frames via closure
    const cycle = 6000;
    const progress = (t % cycle) / cycle;
    const eased = progress * progress;
    const startX = w * 0.5;
    const startY = h * 0.85;
    const rocketY = startY + (-60 - startY) * eased;
    const launchPower = Math.min(1, eased * 1.6);

    // stars — streak downward once the rocket accelerates (warp effect)
    ctx.fillStyle = "rgba(255,255,255,0.6)";
    for (const s of stars) {
      if (launchPower > 0.15 && startedRef.current) {
        s.y += launchPower * 0.012;
        if (s.y > 1) s.y -= 1;
        ctx.strokeStyle = `rgba(255,255,255,${0.25 + launchPower * 0.35})`;
        ctx.lineWidth = s.r * 0.9;
        ctx.beginPath();
        ctx.moveTo(s.x * w, s.y * h);
        ctx.lineTo(s.x * w, s.y * h + launchPower * 26 * s.r);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (!startedRef.current) return;
    if (progress < 0.04) sparksRef.current = [];

    // exhaust sparks — particles ejected from the nozzle, fading fast
    if (progress > 0.02 && launchPower > 0.05) {
      for (let i = 0; i < 3; i++) {
        sparksRef.current.push({
          x: startX + (Math.random() - 0.5) * 8,
          y: rocketY + 20,
          vx: (Math.random() - 0.5) * 1.4,
          vy: 2.2 + Math.random() * 2.2,
          life: 1,
          size: Math.random() * 2.2 + 0.8,
        });
      }
    }
    const sparks = sparksRef.current;
    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i];
      p.x += p.vx;
      p.y += p.vy;
      p.life -= 0.045;
      if (p.life <= 0) { sparks.splice(i, 1); continue; }
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,${150 + Math.floor(p.life * 90)},90,${p.life * 0.85})`;
      ctx.fill();
    }

    // engine flame
    const flameLen = Math.min(130, launchPower * 320) * (0.85 + Math.sin(t * 0.05) * 0.15);
    const fg = ctx.createLinearGradient(startX, rocketY + 20, startX, rocketY + 20 + flameLen);
    fg.addColorStop(0, "rgba(255,220,150,0.95)");
    fg.addColorStop(0.4, "rgba(255,150,80,0.75)");
    fg.addColorStop(1, "rgba(255,150,80,0)");
    ctx.beginPath();
    ctx.moveTo(startX - 7, rocketY + 18);
    ctx.lineTo(startX + 7, rocketY + 18);
    ctx.lineTo(startX, rocketY + 18 + flameLen);
    ctx.closePath();
    ctx.fillStyle = fg;
    ctx.fill();

    // rocket body
    ctx.save();
    ctx.translate(startX, rocketY);
    ctx.beginPath();
    ctx.moveTo(0, -22);
    ctx.lineTo(8, 0);
    ctx.lineTo(-8, 0);
    ctx.closePath();
    ctx.fillStyle = "#ff9d6c";
    ctx.fill();
    // window
    ctx.fillStyle = "#0a0b14";
    ctx.fillRect(-8, 0, 16, 24);
    ctx.beginPath();
    ctx.arc(0, 8, 3.2, 0, Math.PI * 2);
    ctx.fillStyle = "#7dd3ff";
    ctx.fill();
    // fins
    ctx.beginPath();
    ctx.moveTo(-8, 24);
    ctx.lineTo(-16, 32);
    ctx.lineTo(-8, 16);
    ctx.closePath();
    ctx.fillStyle = "#7dd3ff";
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(8, 24);
    ctx.lineTo(16, 32);
    ctx.lineTo(8, 16);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  });

  // first time this scene scrolls into view, start the launch loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || startedRef.current) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) startedRef.current = true;
      },
      { threshold: 0.3 },
    );
    io.observe(canvas);
    return () => io.disconnect();
  }, [canvasRef]);

  return (
    <div className={`${styles.sceneWrap} ${styles.shortScene} ${visible ? styles.visible : ""}`}>
      <canvas ref={canvasRef} aria-label="Rocket launch animation" role="img" />
      <div className={styles.sceneHint}>launch sequence</div>
    </div>
  );
}
