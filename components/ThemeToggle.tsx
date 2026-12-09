"use client";

import { useState } from "react";
import { useTheme } from "@/context/ThemeContext";

/**
 * Minimal theme switch at the base of the navigation rail.
 */
export default function ThemeToggle() {
  const { theme, toggle } = useTheme();
  const [announcement, setAnnouncement] = useState("");

  return (
    <>
      <button
        type="button"
        onClick={() => {
          const next = theme === "light" ? "dark" : "light";
          toggle();
          setAnnouncement(`Switched to ${next} theme`);
        }}
        aria-label="Toggle color theme"
        aria-pressed={theme === "dark"}
        className="flex h-9 w-full items-center justify-between rounded-lg px-2.5 text-[12px] text-text-s transition-colors duration-150 hover:bg-cream hover:text-charcoal"
      >
        <span className="flex items-center gap-2.5">
          <span
            aria-hidden
            className={`inline-block h-2 w-2 rounded-full border border-text-s transition-colors duration-300 ${
              theme === "dark" ? "bg-white" : "bg-charcoal"
            }`}
          />
          <span>Appearance</span>
        </span>
        <span className="font-mono text-[10px] uppercase tracking-[0.1em]">
          {theme === "dark" ? "Dark" : "Light"}
        </span>
      </button>
      <div aria-live="polite" className="sr-only">
        {announcement}
      </div>
    </>
  );
}
