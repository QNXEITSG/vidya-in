"use client";

import { useRef } from "react";
import { Move, Sparkles, ZoomIn } from "lucide-react";
import { GALAXIES, type GalaxySpec } from "./data";
import styles from "./Cosmos.module.css";

export default function GalaxiesOverlay({
  activeKey,
  onSelectGalaxy,
  zoom,
  onZoomChange,
  dragRotationRef,
  discoveredIds,
}: {
  activeKey: GalaxySpec["key"];
  onSelectGalaxy: (key: GalaxySpec["key"]) => void;
  zoom: number;
  onZoomChange: (val: number) => void;
  dragRotationRef: React.MutableRefObject<{ rx: number; ry: number }>;
  discoveredIds: string[];
}) {
  const active = GALAXIES.find((g) => g.key === activeKey) ?? GALAXIES[0];
  const lastPtr = useRef<{ x: number; y: number } | null>(null);

  return (
    <div
      className={`${styles.interactive} mx-auto flex w-full max-w-4xl flex-col items-center gap-4`}
    >
      <div className="text-center">
        <p className={styles.heroKicker}>04 · Extragalactic Structures</p>
        <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-[var(--sp-fg)] sm:text-3xl">
          Galaxies Beyond
        </h2>
        <p className="mt-1 max-w-md text-[13px] text-[var(--sp-muted)]">
          Drag directly across the star cloud to rotate in 3D, switch between
          spiral, elliptical, and irregular morphologies, or zoom in.
        </p>
      </div>

      {/* Dedicated interactive drag-to-rotate touch/pointer pad over the 3D galaxy */}
      <div
        role="region"
        aria-label="Drag to rotate 3D galaxy"
        onPointerDown={(e) => {
          lastPtr.current = { x: e.clientX, y: e.clientY };
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            // ignore
          }
        }}
        onPointerMove={(e) => {
          if (!lastPtr.current) return;
          const dx = e.clientX - lastPtr.current.x;
          const dy = e.clientY - lastPtr.current.y;
          lastPtr.current = { x: e.clientX, y: e.clientY };
          dragRotationRef.current.ry += dx * 0.008;
          dragRotationRef.current.rx = Math.max(
            -1.35,
            Math.min(1.35, dragRotationRef.current.rx + dy * 0.006),
          );
        }}
        onPointerUp={() => {
          lastPtr.current = null;
        }}
        onPointerCancel={() => {
          lastPtr.current = null;
        }}
        className="flex h-[22vh] w-full max-w-xl cursor-grab select-none touch-none items-end justify-center pb-2 active:cursor-grabbing sm:h-[26vh]"
      >
        <span
          className={`${styles.glassPanel} inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--sp-muted)]`}
        >
          <Move size={11} />
          <span>Drag galaxy to rotate · {active.morphologyLabel}</span>
        </span>
      </div>

      <div
        className={`${styles.glassPanel} flex w-full max-w-3xl flex-col gap-4 rounded-2xl p-5`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {GALAXIES.map((g) => {
              const selected = g.key === activeKey;
              const found = discoveredIds.includes(g.key);
              return (
                <button
                  key={g.key}
                  type="button"
                  onClick={() => onSelectGalaxy(g.key)}
                  aria-pressed={selected}
                  className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3.5 font-mono text-[11px] transition-colors ${
                    selected
                      ? "border-[var(--sp-accent)] bg-[var(--sp-pill-active)] font-semibold text-[var(--sp-fg)]"
                      : "border-[var(--sp-glass-border)] text-[var(--sp-muted)] hover:text-[var(--sp-fg)]"
                  }`}
                >
                  <span>{g.name}</span>
                  <span className="opacity-70">({g.morphology})</span>
                  {found && (
                    <span className="text-[10px] text-[var(--sp-accent-2)]">
                      ✦
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <label className="flex items-center gap-2.5 sm:w-52">
            <ZoomIn size={13} className="shrink-0 text-[var(--sp-accent)]" />
            <input
              type="range"
              min={0.7}
              max={1.8}
              step={0.05}
              value={zoom}
              onChange={(e) => onZoomChange(Number(e.target.value))}
              aria-label="Galaxy zoom level"
              className="h-1.5 w-full cursor-pointer accent-[var(--sp-accent)]"
            />
            <span className="w-10 shrink-0 text-right font-mono text-[11px] tabular-nums text-[var(--sp-accent)]">
              {zoom.toFixed(1)}×
            </span>
          </label>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <div className="rounded-xl border border-[var(--sp-glass-border)] px-3 py-2">
            <div className="font-mono text-[9px] uppercase tracking-[0.1em] text-[var(--sp-muted)]">
              Morphology
            </div>
            <div className="mt-0.5 text-[12px] font-semibold text-[var(--sp-fg)]">
              {active.morphologyLabel}
            </div>
          </div>
          <div className="rounded-xl border border-[var(--sp-glass-border)] px-3 py-2">
            <div className="font-mono text-[9px] uppercase tracking-[0.1em] text-[var(--sp-muted)]">
              Diameter
            </div>
            <div className="mt-0.5 text-[12px] font-semibold text-[var(--sp-fg)]">
              {active.diameter}
            </div>
          </div>
          <div className="rounded-xl border border-[var(--sp-glass-border)] px-3 py-2">
            <div className="font-mono text-[9px] uppercase tracking-[0.1em] text-[var(--sp-muted)]">
              Estimated Stars
            </div>
            <div className="mt-0.5 text-[12px] font-semibold text-[var(--sp-fg)]">
              {active.stars}
            </div>
          </div>
          <div className="rounded-xl border border-[var(--sp-glass-border)] px-3 py-2">
            <div className="font-mono text-[9px] uppercase tracking-[0.1em] text-[var(--sp-muted)]">
              Source
            </div>
            <div className="mt-0.5 break-words text-[12px] font-semibold text-[var(--sp-fg)]">
              {active.source}
            </div>
          </div>
        </div>

        <p className="flex items-start gap-2 text-[13px] leading-relaxed text-[var(--sp-muted)]">
          <Sparkles
            size={14}
            className="mt-0.5 shrink-0 text-[var(--sp-accent)]"
          />
          <span>{active.fact}</span>
        </p>
      </div>
    </div>
  );
}
