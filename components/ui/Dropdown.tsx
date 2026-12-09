"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { ChevronDown } from "lucide-react";

export type DropdownOption = {
  id: string;
  label: string;
  href?: string;
  onSelect?: () => void;
  meta?: ReactNode;
};

export function Dropdown({
  label,
  items,
  align = "left",
  className = "",
}: {
  label: string;
  items: DropdownOption[];
  align?: "left" | "right";
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<Array<HTMLElement | null>>([]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent | TouchEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("touchstart", onPointerDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("touchstart", onPointerDown);
    };
  }, [open]);

  function onTriggerKeyDown(e: KeyboardEvent<HTMLButtonElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      requestAnimationFrame(() => itemRefs.current[0]?.focus());
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setOpen(true);
      requestAnimationFrame(() => itemRefs.current[items.length - 1]?.focus());
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  function onItemKeyDown(e: KeyboardEvent<HTMLElement>, idx: number) {
    if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
      triggerRef.current?.focus();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      itemRefs.current[(idx + 1) % items.length]?.focus();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      itemRefs.current[(idx - 1 + items.length) % items.length]?.focus();
    } else if (e.key === "Home") {
      e.preventDefault();
      itemRefs.current[0]?.focus();
    } else if (e.key === "End") {
      e.preventDefault();
      itemRefs.current[items.length - 1]?.focus();
    }
  }

  function onRootBlur(e: FocusEvent<HTMLDivElement>) {
    const nextTarget = e.relatedTarget as Node | null;
    if (nextTarget && !rootRef.current?.contains(nextTarget)) {
      setOpen(false);
    }
  }

  return (
    <div
      ref={rootRef}
      onBlur={onRootBlur}
      className={`relative inline-block ${className}`}
    >
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((v) => !v)}
        onKeyDown={onTriggerKeyDown}
        className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-brdr bg-card px-4 text-sm font-semibold text-charcoal transition-colors duration-fast hover:border-text-s hover:bg-cream md:min-h-[40px]"
      >
        <span>{label}</span>
        <ChevronDown
          size={14}
          aria-hidden
          className={`transition-transform duration-fast ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <div
          id={menuId}
          role="menu"
          className={`absolute top-full z-overlay mt-2 min-w-[220px] rounded-xl border border-brdr bg-card p-1.5 shadow-lg ${
            align === "right" ? "right-0" : "left-0"
          }`}
        >
          {items.map((item, idx) =>
            item.href ? (
              <a
                key={item.id}
                ref={(el) => {
                  itemRefs.current[idx] = el;
                }}
                href={item.href}
                role="menuitem"
                onClick={() => setOpen(false)}
                onKeyDown={(e) => onItemKeyDown(e, idx)}
                className="flex min-h-[40px] items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm text-charcoal transition-colors hover:bg-cream focus:bg-cream focus:outline-none"
              >
                <span>{item.label}</span>
                {item.meta}
              </a>
            ) : (
              <button
                key={item.id}
                ref={(el) => {
                  itemRefs.current[idx] = el;
                }}
                type="button"
                role="menuitem"
                onClick={() => {
                  item.onSelect?.();
                  setOpen(false);
                }}
                onKeyDown={(e) => onItemKeyDown(e, idx)}
                className="flex min-h-[40px] w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm text-charcoal transition-colors hover:bg-cream focus:bg-cream focus:outline-none"
              >
                <span>{item.label}</span>
                {item.meta}
              </button>
            ),
          )}
        </div>
      )}
    </div>
  );
}

export default Dropdown;
