"use client";

import { JOURNEY_SECTIONS, type JourneySectionId } from "./sections";
import styles from "./Cosmos.module.css";

export default function SpaceMiniMap({
  activeId,
  onJump,
}: {
  activeId: JourneySectionId;
  onJump: (id: JourneySectionId) => void;
}) {
  return (
    <>
      {/* Desktop / Tablet vertical mini-map */}
      <nav
        aria-label="Cosmic journey mini-map"
        className="pointer-events-auto fixed right-4 top-1/2 z-30 hidden -translate-y-1/2 flex-col items-end gap-1.5 sm:flex"
      >
        <div
          className={`${styles.glassPanel} flex flex-col gap-1 rounded-2xl p-2`}
        >
          {JOURNEY_SECTIONS.map((sec) => {
            const active = sec.id === activeId;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => onJump(sec.id)}
                aria-current={active ? "location" : undefined}
                className={`group flex items-center justify-end gap-2 rounded-full px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.1em] transition-colors ${
                  active
                    ? "bg-[var(--sp-pill-active)] font-semibold text-[var(--sp-fg)]"
                    : "text-[var(--sp-muted)] hover:text-[var(--sp-fg)]"
                }`}
              >
                <span>
                  {sec.code} {sec.label}
                </span>
                <span
                  aria-hidden
                  className={`h-1.5 w-1.5 rounded-full transition-transform ${
                    active
                      ? "scale-125 bg-[var(--sp-accent)]"
                      : "bg-[var(--sp-muted)] opacity-50 group-hover:opacity-100"
                  }`}
                />
              </button>
            );
          })}
        </div>
      </nav>

      {/* Mobile compact bottom jump rail */}
      <nav
        aria-label="Mobile cosmic journey map"
        className="pointer-events-auto fixed inset-x-3 bottom-3 z-30 flex justify-center sm:hidden"
      >
        <div
          className={`${styles.glassStrong} no-scrollbar flex max-w-full items-center gap-1 overflow-x-auto rounded-full px-2 py-1.5`}
        >
          {JOURNEY_SECTIONS.map((sec) => {
            const active = sec.id === activeId;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => onJump(sec.id)}
                aria-current={active ? "location" : undefined}
                className={`shrink-0 rounded-full px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.08em] transition-colors ${
                  active
                    ? "bg-[var(--sp-pill-active)] font-semibold text-[var(--sp-fg)]"
                    : "text-[var(--sp-muted)]"
                }`}
              >
                {sec.code} {sec.label}
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
