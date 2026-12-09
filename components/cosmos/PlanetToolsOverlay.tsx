"use client";

import { useState } from "react";
import { Calculator, Pause, Play, RotateCcw, Sparkles, X } from "lucide-react";
import { INFO, PLANETS, type PlanetSpec } from "./data";
import styles from "./Cosmos.module.css";

function formatYearsOnPlanet(earthAge: number, periodDays: number): string {
  const yrs = (earthAge * 365.25) / periodDays;
  if (yrs >= 10) return yrs.toFixed(1);
  if (yrs >= 1) return yrs.toFixed(2);
  return yrs.toFixed(3);
}

export default function PlanetToolsOverlay({
  paused,
  onTogglePause,
  speed,
  onSpeedChange,
  selectedPlanetKey,
  onSelectPlanet,
  onClearPlanet,
  discoveredIds,
}: {
  paused: boolean;
  onTogglePause: () => void;
  speed: number;
  onSpeedChange: (val: number) => void;
  selectedPlanetKey: string | null;
  onSelectPlanet: (key: PlanetSpec["key"]) => void;
  onClearPlanet: () => void;
  discoveredIds: string[];
}) {
  const [calcOpen, setCalcOpen] = useState(false);
  const [earthWeight, setEarthWeight] = useState("65");
  const [earthAge, setEarthAge] = useState("22");

  const weightNum = Math.max(1, Number(earthWeight) || 65);
  const ageNum = Math.max(0.5, Number(earthAge) || 22);

  const activeSpec = PLANETS.find((p) => p.key === selectedPlanetKey) ?? null;
  const activeInfo = selectedPlanetKey ? INFO[selectedPlanetKey] ?? null : null;

  return (
    <div
      className={`${styles.interactive} mx-auto flex w-full max-w-5xl flex-col items-center gap-4`}
    >
      {/* Top scene heading + disclaimer pill (stays compact so 3D planets take center stage) */}
      <div className="flex flex-col items-center text-center">
        <p className={styles.heroKicker}>02 · Heliocentric System</p>
        <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-[var(--sp-fg)] sm:text-3xl">
          The Solar System
        </h2>
        <p className="mt-1 max-w-md text-[13px] text-[var(--sp-muted)]">
          Accurate relative orbital order and speeds (NASA Fact Sheet). Tap any
          planet to zoom in.{" "}
          <span className="font-mono text-[11px] opacity-85">
            [Visual scale compressed]
          </span>
        </p>
      </div>

      {/* Interactive Spacer pushing controls gently toward bottom half of Scene 2 */}
      <div className="h-[22vh] sm:h-[26vh]" aria-hidden />

      {/* Focused Planet Glass Panel (when zoomed into a planet) */}
      {activeInfo && activeSpec && (
        <div
          role="dialog"
          aria-label={`${activeInfo.name} details`}
          className={`${styles.glassStrong} w-full max-w-xl rounded-2xl p-5 shadow-2xl`}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-xl font-bold text-[var(--sp-fg)]">
                  {activeInfo.name}
                </h3>
                <span className="rounded-full border border-[var(--sp-glass-border)] px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--sp-accent)]">
                  {activeInfo.type}
                </span>
                {discoveredIds.includes(activeSpec.key) && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[var(--sp-glass-border)] bg-[var(--sp-pill-active)] px-2 py-0.5 font-mono text-[10px] text-[var(--sp-accent-2)]">
                    <Sparkles size={10} />
                    Discovered
                  </span>
                )}
              </div>
              {activeInfo.source && (
                <p className="mt-0.5 font-mono text-[10px] text-[var(--sp-muted)]">
                  Source: {activeInfo.source}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={onClearPlanet}
              aria-label="Zoom out from planet"
              className="inline-flex min-h-[36px] shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-[var(--sp-glass-border)] px-3 font-mono text-[11px] text-[var(--sp-fg)] transition-colors hover:bg-[var(--sp-pill-active)]"
            >
              <X size={13} />
              <span>Zoom out</span>
            </button>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {activeInfo.stats.map(([label, val]) => (
              <div
                key={label}
                className="rounded-xl border border-[var(--sp-glass-border)] px-3 py-2"
              >
                <div className="font-mono text-[9px] uppercase tracking-[0.1em] text-[var(--sp-muted)]">
                  {label}
                </div>
                <div className="mt-0.5 text-[12px] font-semibold text-[var(--sp-fg)]">
                  {val}
                </div>
              </div>
            ))}
          </div>

          {/* Live personal Weight & Age readout right inside the zoomed planet card */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--sp-glass-border)] bg-[var(--sp-pill-active)] px-3.5 py-2.5 text-[12px]">
            <span>
              On <strong>{activeInfo.name}</strong> ({weightNum} kg, {ageNum}{" "}
              yrs on Earth):
            </span>
            <span className="font-mono font-semibold text-[var(--sp-accent)]">
              {(weightNum * activeSpec.gravityRatio).toFixed(1)} kg ·{" "}
              {formatYearsOnPlanet(ageNum, activeSpec.periodDays)} orbital yrs
            </span>
          </div>

          <p className="mt-3 text-[13px] leading-relaxed text-[var(--sp-muted)]">
            ✦ {activeInfo.fact}
          </p>
        </div>
      )}

      {/* Scene 2 Control Dock: Pause, Speed Slider, Quick Planet Picker & Calculator Toggle */}
      <div
        className={`${styles.glassPanel} flex w-full max-w-3xl flex-col gap-3 rounded-2xl p-4`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onTogglePause}
              aria-pressed={paused}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[var(--sp-glass-border)] px-3.5 font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--sp-fg)] transition-colors hover:bg-[var(--sp-pill-active)]"
            >
              {paused ? <Play size={13} /> : <Pause size={13} />}
              <span>{paused ? "Resume" : "Pause"}</span>
            </button>

            {selectedPlanetKey && (
              <button
                type="button"
                onClick={onClearPlanet}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[var(--sp-glass-border)] px-3 font-mono text-[11px] text-[var(--sp-muted)] transition-colors hover:text-[var(--sp-fg)]"
              >
                <RotateCcw size={12} />
                <span>Reset view</span>
              </button>
            )}
          </div>

          {/* Time-speed slider */}
          <label className="flex flex-1 items-center gap-3 sm:max-w-xs">
            <span className="shrink-0 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--sp-muted)]">
              Speed
            </span>
            <input
              type="range"
              min={0.2}
              max={20}
              step={0.2}
              value={speed}
              onChange={(e) => onSpeedChange(Number(e.target.value))}
              aria-label="Orbital simulation speed"
              className="h-1.5 w-full cursor-pointer accent-[var(--sp-accent)]"
            />
            <span className="w-11 shrink-0 text-right font-mono text-[11px] tabular-nums text-[var(--sp-accent)]">
              {speed.toFixed(1)}×
            </span>
          </label>

          <button
            type="button"
            onClick={() => setCalcOpen((v) => !v)}
            aria-expanded={calcOpen}
            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-3.5 font-mono text-[11px] font-semibold transition-colors ${
              calcOpen
                ? "border-[var(--sp-accent)] bg-[var(--sp-pill-active)] text-[var(--sp-fg)]"
                : "border-[var(--sp-glass-border)] text-[var(--sp-fg)] hover:bg-[var(--sp-pill-active)]"
            }`}
          >
            <Calculator size={13} />
            <span>Weight &amp; Age</span>
          </button>
        </div>

        {/* Accessible Planet Quick-Select Bar */}
        <div
          className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pt-1"
          aria-label="Select a planet"
        >
          {PLANETS.map((p) => {
            const active = selectedPlanetKey === p.key;
            const discovered = discoveredIds.includes(p.key);
            return (
              <button
                key={p.key}
                type="button"
                onClick={() =>
                  active ? onClearPlanet() : onSelectPlanet(p.key)
                }
                aria-pressed={active}
                className={`inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-full border px-3 font-mono text-[11px] transition-colors ${
                  active
                    ? "border-[var(--sp-accent)] bg-[var(--sp-pill-active)] font-semibold text-[var(--sp-fg)]"
                    : "border-[var(--sp-glass-border)] text-[var(--sp-muted)] hover:text-[var(--sp-fg)]"
                }`}
              >
                <span
                  aria-hidden
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: p.color }}
                />
                <span>{p.name}</span>
                {discovered && (
                  <span aria-label="discovered" className="text-[10px] text-[var(--sp-accent-2)]">
                    ✦
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Weight & Age Across All Planets Calculator */}
        {calcOpen && (
          <div className="border-t border-[var(--sp-glass-border)] pt-3">
            <div className="flex flex-wrap items-end gap-3">
              <label className="flex flex-col gap-1 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--sp-muted)]">
                <span>Earth Weight (kg)</span>
                <input
                  type="number"
                  min={1}
                  max={500}
                  value={earthWeight}
                  onChange={(e) => setEarthWeight(e.target.value)}
                  className="h-9 w-28 rounded-lg border border-[var(--sp-glass-border)] bg-transparent px-2.5 text-[13px] font-semibold text-[var(--sp-fg)] outline-none focus:border-[var(--sp-accent)]"
                />
              </label>
              <label className="flex flex-col gap-1 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--sp-muted)]">
                <span>Earth Age (years)</span>
                <input
                  type="number"
                  min={0.5}
                  max={130}
                  step={0.5}
                  value={earthAge}
                  onChange={(e) => setEarthAge(e.target.value)}
                  className="h-9 w-28 rounded-lg border border-[var(--sp-glass-border)] bg-transparent px-2.5 text-[13px] font-semibold text-[var(--sp-fg)] outline-none focus:border-[var(--sp-accent)]"
                />
              </label>
              <span className="font-mono text-[10px] text-[var(--sp-muted)]">
                Based on NASA Fact Sheet surface gravity &amp; sidereal orbital
                periods
              </span>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {PLANETS.map((p) => (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => onSelectPlanet(p.key)}
                  className={`rounded-xl border p-2.5 text-left transition-colors ${
                    selectedPlanetKey === p.key
                      ? "border-[var(--sp-accent)] bg-[var(--sp-pill-active)]"
                      : "border-[var(--sp-glass-border)] hover:bg-[var(--sp-pill-active)]"
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--sp-fg)]">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: p.color }}
                    />
                    <span>{p.name}</span>
                  </div>
                  <div className="mt-1 font-mono text-[11px] text-[var(--sp-accent)]">
                    {(weightNum * p.gravityRatio).toFixed(1)} kg
                  </div>
                  <div className="font-mono text-[10px] text-[var(--sp-muted)]">
                    {formatYearsOnPlanet(ageNum, p.periodDays)} yrs
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
