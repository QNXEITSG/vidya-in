"use client";

import { useState } from "react";
import { Award, Compass, Info, Volume2, VolumeX } from "lucide-react";
import type { CameraWaypoint } from "./sections";
import { DISCOVERY_CATALOG } from "./badges";
import styles from "./Cosmos.module.css";

export default function SpaceHud({
  activeSection,
  distanceText,
  soundOn,
  onToggleSound,
  discoveredIds,
}: {
  activeSection: CameraWaypoint;
  distanceText: string;
  soundOn: boolean;
  onToggleSound: () => void;
  discoveredIds: string[];
}) {
  const [showScaleNote, setShowScaleNote] = useState(false);

  return (
    <header
      aria-label="Flight telemetry HUD"
      className="pointer-events-none fixed inset-x-0 top-0 z-30 flex flex-wrap items-center justify-between gap-2 pb-2 pl-16 pr-4 pt-4 md:pl-20 md:pr-6"
    >
      {/* Left telemetry pill: current cosmic zone + live Earth distance */}
      <div
        className={`${styles.glassPanel} pointer-events-auto flex items-center gap-3 rounded-full px-3.5 py-1.5`}
      >
        <Compass size={14} className="shrink-0 text-[var(--sp-accent)]" />
        <div className="flex items-center gap-2 font-mono text-[11px]">
          <span className="font-semibold tracking-[0.08em] text-[var(--sp-fg)]">
            {activeSection.code} · {activeSection.location}
          </span>
          <span aria-hidden className="hidden text-[var(--sp-muted)] sm:inline">
            |
          </span>
          <span className="hidden tabular-nums text-[var(--sp-accent)] sm:inline">
            {distanceText}
          </span>
        </div>
      </div>

      {/* Right telemetry pills: distance (mobile), not-to-scale notice, badges, sound */}
      <div className="pointer-events-auto flex flex-wrap items-center gap-2">
        <span
          className={`${styles.glassPanel} inline-flex items-center rounded-full px-3 py-1 font-mono text-[10px] tabular-nums text-[var(--sp-accent)] sm:hidden`}
        >
          {distanceText}
        </span>

        <div className="relative">
          <button
            type="button"
            onClick={() => setShowScaleNote((v) => !v)}
            aria-expanded={showScaleNote}
            className={`${styles.glassPanel} inline-flex h-8 items-center gap-1.5 rounded-full px-3 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--sp-muted)] transition-colors hover:text-[var(--sp-fg)]`}
          >
            <Info size={12} />
            <span className="hidden sm:inline">Artistic · Not to scale</span>
            <span className="sm:hidden">Scale</span>
          </button>
          {showScaleNote && (
            <div
              role="status"
              className={`${styles.glassStrong} absolute right-0 top-10 z-50 w-64 rounded-xl p-3 text-[11px] leading-relaxed text-[var(--sp-muted)] shadow-xl`}
            >
              Orbital radii and cosmic separations are compressed so all objects
              stay visible together. Numeric facts and ratios come from NASA &amp;
              ISRO datasets.
            </div>
          )}
        </div>

        <div
          className={`${styles.glassPanel} inline-flex h-8 items-center gap-1.5 rounded-full px-3 font-mono text-[10px] tabular-nums text-[var(--sp-fg)]`}
          title="Objects discovered across your journey"
        >
          <Award size={12} className="text-[var(--sp-accent-2)]" />
          <span>
            {discoveredIds.length}/{DISCOVERY_CATALOG.length}
          </span>
        </div>

        <button
          type="button"
          onClick={onToggleSound}
          aria-pressed={soundOn}
          aria-label={soundOn ? "Mute ambient audio" : "Enable ambient audio"}
          className={`${styles.glassPanel} inline-flex h-8 items-center gap-1.5 rounded-full px-3 font-mono text-[10px] uppercase tracking-[0.08em] transition-colors hover:text-[var(--sp-fg)] ${
            soundOn ? "text-[var(--sp-accent)]" : "text-[var(--sp-muted)]"
          }`}
        >
          {soundOn ? <Volume2 size={13} /> : <VolumeX size={13} />}
          <span className="hidden sm:inline">
            {soundOn ? "Sound On" : "Sound Off"}
          </span>
        </button>
      </div>
    </header>
  );
}
