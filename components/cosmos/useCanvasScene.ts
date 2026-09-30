"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Shared canvas-scene plumbing:
 *  - crisp rendering on high-DPI screens (devicePixelRatio, capped at 2)
 *  - ResizeObserver keeps the buffer matched to the element box
 *  - the animation loop runs ONLY while the canvas is near the viewport
 *    (IntersectionObserver) and the tab is visible — idle scenes cost nothing
 *  - prefers-reduced-motion draws a single static frame instead of animating
 *
 * draw receives a context scaled to CSS pixels and a timestamp (ms).
 */
export function useCanvasScene(
  draw: (ctx: CanvasRenderingContext2D, t: number, w: number, h: number) => void,
) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [visible, setVisible] = useState(false);
  const drawRef = useRef(draw);
  drawRef.current = draw;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let running = false;
    let nearViewport = false;
    let tabVisible = !document.hidden;
    let w = 0;
    let h = 0;

    const frame = (t: number) => {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.setTransform(window.devicePixelRatio > 2 ? 2 : window.devicePixelRatio, 0, 0, window.devicePixelRatio > 2 ? 2 : window.devicePixelRatio, 0, 0);
      drawRef.current(ctx, t, w, h);
      if (running) raf = requestAnimationFrame(frame);
    };

    const start = () => {
      if (running || reduced) return;
      running = true;
      raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };
    const sync = () => {
      if (nearViewport && tabVisible) start();
      else stop();
      if (reduced) frame(performance.now()); // one static frame
    };

    const fit = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = rect.width;
      h = rect.height;
      canvas.width = Math.max(1, Math.round(w * dpr));
      canvas.height = Math.max(1, Math.round(h * dpr));
      sync();
    };

    const ro = new ResizeObserver(fit);
    ro.observe(canvas);
    fit();

    const io = new IntersectionObserver(
      (entries) => {
        nearViewport = entries[0]?.isIntersecting ?? false;
        sync();
      },
      { rootMargin: "120px" },
    );
    io.observe(canvas);

    const onVis = () => {
      tabVisible = !document.hidden;
      sync();
    };
    document.addEventListener("visibilitychange", onVis);

    return () => {
      stop();
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  // reveal-on-scroll state for the wrapper (CSS transition)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          io.disconnect();
        }
      },
      { threshold: 0.15 },
    );
    io.observe(canvas);
    return () => io.disconnect();
  }, []);

  return { canvasRef, visible };
}

/** Local pointer coordinates in CSS pixels, for hit-testing. */
export function localPoint(canvas: HTMLCanvasElement, e: { clientX: number; clientY: number }) {
  const rect = canvas.getBoundingClientRect();
  return { x: e.clientX - rect.left, y: e.clientY - rect.top };
}
