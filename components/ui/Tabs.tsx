"use client";

import { useId, useRef, type KeyboardEvent, type ReactNode } from "react";

export type TabItem = {
  id: string;
  label: string;
  content: ReactNode;
  disabled?: boolean;
};

export function Tabs({
  items,
  value,
  onValueChange,
  ariaLabel,
  className = "",
}: {
  items: TabItem[];
  value: string;
  onValueChange: (id: string) => void;
  ariaLabel: string;
  className?: string;
}) {
  const baseId = useId();
  const btnRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const enabledIndices = items
    .map((item, idx) => (!item.disabled ? idx : -1))
    .filter((i) => i !== -1);

  function moveFocus(currentIdx: number, dir: 1 | -1 | "home" | "end") {
    if (enabledIndices.length === 0) return;
    let targetIdx: number;
    if (dir === "home") targetIdx = enabledIndices[0];
    else if (dir === "end") targetIdx = enabledIndices[enabledIndices.length - 1];
    else {
      const pos = enabledIndices.indexOf(currentIdx);
      const nextPos = (pos + dir + enabledIndices.length) % enabledIndices.length;
      targetIdx = enabledIndices[nextPos];
    }
    const target = items[targetIdx];
    if (target) {
      onValueChange(target.id);
      btnRefs.current[targetIdx]?.focus();
    }
  }

  function onKeyDown(e: KeyboardEvent<HTMLButtonElement>, idx: number) {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      moveFocus(idx, 1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      moveFocus(idx, -1);
    } else if (e.key === "Home") {
      e.preventDefault();
      moveFocus(idx, "home");
    } else if (e.key === "End") {
      e.preventDefault();
      moveFocus(idx, "end");
    }
  }

  const activeItem = items.find((i) => i.id === value) ?? items[0];

  return (
    <div className={className}>
      <div
        role="tablist"
        aria-label={ariaLabel}
        className="inline-flex flex-wrap gap-1 rounded-xl border border-brdr bg-cream p-1"
      >
        {items.map((item, idx) => {
          const selected = item.id === activeItem?.id;
          return (
            <button
              key={item.id}
              ref={(el) => {
                btnRefs.current[idx] = el;
              }}
              type="button"
              role="tab"
              id={`${baseId}-tab-${item.id}`}
              aria-selected={selected}
              aria-controls={`${baseId}-panel-${item.id}`}
              tabIndex={selected ? 0 : -1}
              disabled={item.disabled}
              onClick={() => onValueChange(item.id)}
              onKeyDown={(e) => onKeyDown(e, idx)}
              className={`min-h-[38px] rounded-lg px-3.5 text-xs font-semibold transition-colors duration-fast disabled:cursor-not-allowed disabled:opacity-45 ${
                selected
                  ? "bg-card text-charcoal shadow-sm"
                  : "text-text-s hover:text-charcoal"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {activeItem && (
        <div
          role="tabpanel"
          id={`${baseId}-panel-${activeItem.id}`}
          aria-labelledby={`${baseId}-tab-${activeItem.id}`}
          tabIndex={0}
          className="mt-4 focus:outline-none"
        >
          {activeItem.content}
        </div>
      )}
    </div>
  );
}

export default Tabs;
