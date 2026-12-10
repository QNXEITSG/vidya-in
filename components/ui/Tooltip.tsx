"use client";

import { type ReactNode, useEffect, useId, useState } from "react";

export function Tooltip({
  content,
  children,
  className = "",
}: {
  content: string;
  children: ReactNode;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const tipId = useId();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <span
      className={`relative inline-flex items-center ${className}`}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
    >
      <span aria-describedby={open ? tipId : undefined} className="inline-flex">
        {children}
      </span>
      {open && (
        <span
          id={tipId}
          role="tooltip"
          className="pointer-events-none absolute bottom-full left-1/2 z-toast mb-2 -translate-x-1/2 whitespace-nowrap rounded-md border border-brdr bg-charcoal px-2.5 py-1 font-mono text-[11px] font-medium text-bg shadow-md"
        >
          {content}
        </span>
      )}
    </span>
  );
}

export default Tooltip;
