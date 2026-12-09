"use client";

import { useId } from "react";

export function Switch({
  checked,
  onCheckedChange,
  label,
  description,
  disabled = false,
  className = "",
}: {
  checked: boolean;
  onCheckedChange: (next: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
  className?: string;
}) {
  const labelId = useId();
  const descId = description ? `${labelId}-desc` : undefined;

  return (
    <div className={`flex items-center justify-between gap-4 ${className}`}>
      <div className="min-w-0">
        <span id={labelId} className="block text-sm font-medium text-charcoal">
          {label}
        </span>
        {description && (
          <span id={descId} className="block text-xs text-text-s">
            {description}
          </span>
        )}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={labelId}
        aria-describedby={descId}
        disabled={disabled}
        onClick={() => onCheckedChange(!checked)}
        className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors duration-fast disabled:cursor-not-allowed disabled:opacity-45 ${
          checked
            ? "border-accent bg-accent"
            : "border-brdr bg-surf2"
        }`}
      >
        <span
          aria-hidden
          className={`inline-block h-5 w-5 transform rounded-full bg-bg shadow-sm transition-transform duration-fast ${
            checked ? "translate-x-6" : "translate-x-1"
          }`}
        />
      </button>
    </div>
  );
}

export default Switch;
