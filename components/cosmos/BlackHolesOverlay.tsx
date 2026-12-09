"use client";

import { Flame, RotateCcw, Sparkles } from "lucide-react";
import { BLACK_HOLES, type BlackHoleSpec } from "./data";
import type { ProbeTelemetry } from "./BlackHoles3D";
import styles from "./Cosmos.module.css";

export default function BlackHolesOverlay({
  activeKey,
  onSelectBlackHole,
  probeTelemetry,
  onDropProbe,
  discoveredIds,
}: {
  activeKey: BlackHoleSpec["key"];
  onSelectBlackHole: (key: BlackHoleSpec["key"]) => void;
  probeTelemetry: ProbeTelemetry;
  onDropProbe: () => void;
  discoveredIds: string[];
}) {
  const active =
    BLACK_HOLES.find((b) => b.key === activeKey) ?? BLACK_HOLES[0];

  return (
    <div
      className={`${styles.interactive} mx-auto flex w-full max-w-4xl flex-col items-center gap-4`}
    >
      <div className="text-center">
        <p className={styles.heroKicker}>03 · Relativistic Singularity</p>
        <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-[var(--sp-fg)] sm:text-3xl">
          Black Holes &amp; Lensing
        </h2>
        <p className="mt-1 max-w-md text-[13px] text-[var(--sp-muted)]">
          Photon ring lensing and Doppler-beamed accretion disk. Drop a probe to
          observe tidal stretching and time dilation.
        </p>
      </div>

      {/* Central visual breathing room for 3D Black Hole */}
      <div className="h-[22vh] sm:h-[26vh]" aria-hidden />

      <div
        className={`${styles.glassPanel} flex w-full max-w-3xl flex-col gap-4 rounded-2xl p-5`}
      >
        {/* Black hole selector pills + Drop a Probe CTA */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {BLACK_HOLES.map((bh) => {
              const selected = bh.key === activeKey;
              const found = discoveredIds.includes(bh.key);
              return (
                <button
                  key={bh.key}
                  type="button"
                  onClick={() => onSelectBlackHole(bh.key)}
                  aria-pressed={selected}
                  className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3.5 font-mono text-[11px] transition-colors ${
                    selected
                      ? "border-[var(--sp-accent)] bg-[var(--sp-pill-active)] font-semibold text-[var(--sp-fg)]"
                      : "border-[var(--sp-glass-border)] text-[var(--sp-muted)] hover:text-[var(--sp-fg)]"
                  }`}
                >
                  <span>{bh.name}</span>
                  {found && (
                    <span className="text-[10px] text-[var(--sp-accent-2)]">
                      ✦
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onDropProbe}
            className="inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-full border border-[var(--sp-accent)] bg-[var(--sp-pill-active)] px-4 font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--sp-fg)] transition-transform hover:scale-[1.02] active:scale-95"
          >
            {probeTelemetry.active && !probeTelemetry.finished ? (
              <RotateCcw size={13} />
            ) : (
              <Flame size={13} className="text-[var(--sp-accent-2)]" />
            )}
            <span>
              {probeTelemetry.active
                ? probeTelemetry.finished
                  ? "Drop another probe"
                  : "Reset probe"
                : "Drop a probe"}
            </span>
          </button>
        </div>

        {/* Probe stretching + gravitational time-dilation telemetry */}
        {probeTelemetry.active && (
          <div className="grid grid-cols-3 gap-2 rounded-xl border border-[var(--sp-glass-border)] bg-[var(--sp-pill-active)] p-3 font-mono">
            <div>
              <div className="text-[9px] uppercase tracking-[0.1em] text-[var(--sp-muted)]">
                Probe Clock Rate
              </div>
              <div className="mt-0.5 text-[13px] font-bold tabular-nums text-[var(--sp-accent)]">
                {(probeTelemetry.dilationFactor * 100).toFixed(1)}%
              </div>
            </div>
            <div>
              <div className="text-[9px] uppercase tracking-[0.1em] text-[var(--sp-muted)]">
                Tidal Stretch
              </div>
              <div className="mt-0.5 text-[13px] font-bold tabular-nums text-[var(--sp-accent-2)]">
                {probeTelemetry.stretchFactor.toFixed(1)}×
              </div>
            </div>
            <div>
              <div className="text-[9px] uppercase tracking-[0.1em] text-[var(--sp-muted)]">
                Horizon Radius
              </div>
              <div className="mt-0.5 text-[13px] font-bold tabular-nums text-[var(--sp-fg)]">
                {probeTelemetry.finished
                  ? "Frozen at r_s"
                  : `${probeTelemetry.distanceRs.toFixed(2)} r_s`}
              </div>
            </div>
          </div>
        )}

        {/* Active black hole astrophysical facts */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <div className="rounded-xl border border-[var(--sp-glass-border)] px-3 py-2">
            <div className="font-mono text-[9px] uppercase tracking-[0.1em] text-[var(--sp-muted)]">
              Mass
            </div>
            <div className="mt-0.5 text-[12px] font-semibold text-[var(--sp-fg)]">
              {active.massSolar}
            </div>
          </div>
          <div className="rounded-xl border border-[var(--sp-glass-border)] px-3 py-2">
            <div className="font-mono text-[9px] uppercase tracking-[0.1em] text-[var(--sp-muted)]">
              Schwarzschild ∅
            </div>
            <div className="mt-0.5 text-[12px] font-semibold text-[var(--sp-fg)]">
              {active.schwarzschildKm}
            </div>
          </div>
          <div className="rounded-xl border border-[var(--sp-glass-border)] px-3 py-2">
            <div className="font-mono text-[9px] uppercase tracking-[0.1em] text-[var(--sp-muted)]">
              Distance
            </div>
            <div className="mt-0.5 break-words text-[12px] font-semibold text-[var(--sp-fg)]">
              {active.distance}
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
