"use client";

import { useState } from "react";
import { Rocket, Ruler, Sparkles } from "lucide-react";
import { MISSIONS, SCALE_OBJECTS, type MissionSpec } from "./data";
import { computeMissionStage } from "./Missions3D";
import styles from "./Cosmos.module.css";

export default function MissionsOverlay({
  missionProgress,
  onScrubMission,
  activeMissionKey,
  onSelectMission,
  discoveredIds,
}: {
  missionProgress: number;
  onScrubMission: (val: number) => void;
  activeMissionKey: MissionSpec["key"];
  onSelectMission: (key: MissionSpec["key"]) => void;
  discoveredIds: string[];
}) {
  const [scaleIdx, setScaleIdx] = useState(0);
  const stage = computeMissionStage(missionProgress);
  const activeMission =
    MISSIONS.find((m) => m.key === activeMissionKey) ?? MISSIONS[0];
  const scaleObj = SCALE_OBJECTS[scaleIdx] ?? SCALE_OBJECTS[0];
  const earthRatio = scaleObj.diameterKm / 12_756;

  // Logarithmic visual diameter for responsive comparison strip (0.14..1.0)
  const logEarth = Math.log10(12_756);
  const logMax = Math.log10(390_000_000_000);
  const normScale = Math.max(
    0.16,
    (Math.log10(scaleObj.diameterKm) - logEarth) / (logMax - logEarth),
  );

  return (
    <div
      className={`${styles.interactive} mx-auto flex w-full max-w-4xl flex-col items-center gap-4`}
    >
      <div className="text-center">
        <p className={styles.heroKicker}>05 · Spacecraft &amp; Cosmic Scale</p>
        <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-[var(--sp-fg)] sm:text-3xl">
          Reaching Beyond
        </h2>
        <p className="mt-1 max-w-md text-[13px] text-[var(--sp-muted)]">
          Scroll to drive the multi-stage rocket ascent, inspect ISRO &amp; NASA
          missions, and compare cosmic scales.
        </p>
      </div>

      {/* Live rocket telemetry badge floating beside 3D launch vehicle */}
      <div className="flex h-[20vh] w-full items-end justify-center pb-2 sm:h-[24vh]">
        <div
          className={`${styles.glassPanel} flex flex-wrap items-center gap-3 rounded-full px-4 py-1.5 font-mono text-[11px]`}
        >
          <Rocket size={13} className="text-[var(--sp-accent-2)]" />
          <span className="font-semibold text-[var(--sp-fg)]">
            {stage.phase}
          </span>
          <span className="text-[var(--sp-accent)]">{stage.code}</span>
        </div>
      </div>

      {/* Launch sequence scrubber + ISRO & NASA Missions Timeline */}
      <div
        className={`${styles.glassPanel} flex w-full max-w-3xl flex-col gap-4 rounded-2xl p-5`}
      >
        <label className="flex items-center gap-3">
          <span className="shrink-0 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--sp-muted)]">
            Ascent Scrub
          </span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={missionProgress}
            onChange={(e) => onScrubMission(Number(e.target.value))}
            aria-label="Rocket ascent timeline scrubber"
            className="h-1.5 w-full cursor-pointer accent-[var(--sp-accent-2)]"
          />
          <span className="w-10 shrink-0 text-right font-mono text-[11px] tabular-nums text-[var(--sp-accent)]">
            {Math.round(missionProgress * 100)}%
          </span>
        </label>

        {/* Real Missions Timeline Selector */}
        <div className="flex flex-wrap items-center gap-1.5">
          {MISSIONS.map((m) => {
            const active = m.key === activeMissionKey;
            const found = discoveredIds.includes(m.key);
            return (
              <button
                key={m.key}
                type="button"
                onClick={() => onSelectMission(m.key)}
                aria-pressed={active}
                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3.5 font-mono text-[11px] transition-colors ${
                  active
                    ? "border-[var(--sp-accent)] bg-[var(--sp-pill-active)] font-semibold text-[var(--sp-fg)]"
                    : "border-[var(--sp-glass-border)] text-[var(--sp-muted)] hover:text-[var(--sp-fg)]"
                }`}
              >
                <span className="opacity-75">{m.agency}</span>
                <span>{m.name}</span>
                {found && (
                  <span className="text-[10px] text-[var(--sp-accent-2)]">
                    ✦
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <div className="rounded-xl border border-[var(--sp-glass-border)] px-3 py-2">
            <div className="font-mono text-[9px] uppercase tracking-[0.1em] text-[var(--sp-muted)]">
              Launch
            </div>
            <div className="mt-0.5 text-[12px] font-semibold text-[var(--sp-fg)]">
              {activeMission.launchDate}
            </div>
          </div>
          <div className="rounded-xl border border-[var(--sp-glass-border)] px-3 py-2">
            <div className="font-mono text-[9px] uppercase tracking-[0.1em] text-[var(--sp-muted)]">
              Destination
            </div>
            <div className="mt-0.5 text-[12px] font-semibold text-[var(--sp-fg)]">
              {activeMission.destination}
            </div>
          </div>
          <div className="rounded-xl border border-[var(--sp-glass-border)] px-3 py-2">
            <div className="font-mono text-[9px] uppercase tracking-[0.1em] text-[var(--sp-muted)]">
              Distance / Status
            </div>
            <div className="mt-0.5 text-[12px] font-semibold text-[var(--sp-accent)]">
              {activeMission.distanceLabel}
            </div>
          </div>
        </div>

        <p className="text-[13px] leading-relaxed text-[var(--sp-fg)]">
          {activeMission.summary}
        </p>
        <p className="flex items-start gap-2 text-[12px] leading-relaxed text-[var(--sp-muted)]">
          <Sparkles
            size={13}
            className="mt-0.5 shrink-0 text-[var(--sp-accent-2)]"
          />
          <span>
            {activeMission.highlight} ({activeMission.source})
          </span>
        </p>

        {/* Scale Comparison Slider (Earth -> Sun -> Black Hole) */}
        <div className="border-t border-[var(--sp-glass-border)] pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--sp-fg)]">
              <Ruler size={12} className="text-[var(--sp-accent)]" />
              <span>Scale Comparison · {scaleObj.label}</span>
            </span>
            <span className="font-mono text-[10px] text-[var(--sp-muted)]">
              Logarithmic preview · Exact km below
            </span>
          </div>

          <input
            type="range"
            min={0}
            max={SCALE_OBJECTS.length - 1}
            step={1}
            value={scaleIdx}
            onChange={(e) => setScaleIdx(Number(e.target.value))}
            aria-label="Cosmic scale comparison slider"
            className="mt-2.5 h-1.5 w-full cursor-pointer accent-[var(--sp-accent)]"
          />

          <div className="mt-3 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[var(--sp-glass-border)] bg-[var(--sp-pill-active)] p-3.5">
            <div className="flex items-center gap-3">
              <div
                aria-hidden
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[var(--sp-glass-border)]"
              >
                <span
                  className="rounded-full transition-all duration-300"
                  style={{
                    width: `${Math.round(normScale * 40)}px`,
                    height: `${Math.round(normScale * 40)}px`,
                    backgroundColor: scaleObj.color,
                  }}
                />
              </div>
              <div>
                <div className="text-[13px] font-bold text-[var(--sp-fg)]">
                  {scaleObj.label}
                </div>
                <div className="text-[12px] text-[var(--sp-muted)]">
                  {scaleObj.note}
                </div>
              </div>
            </div>
            <div className="text-right font-mono">
              <div className="text-[12px] font-bold tabular-nums text-[var(--sp-accent)]">
                {scaleObj.diameterKm.toLocaleString("en-US")} km ∅
              </div>
              <div className="text-[10px] text-[var(--sp-muted)]">
                {earthRatio >= 1_000_000
                  ? `${(earthRatio / 1e6).toFixed(1)}M× Earth`
                  : earthRatio >= 100
                    ? `~${Math.round(earthRatio).toLocaleString("en-US")}× Earth`
                    : `${earthRatio.toFixed(1)}× Earth`}{" "}
                · {scaleObj.source}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
