"use client";

import { useState } from "react";
import { useTheme } from "@/context/ThemeContext";

/**
 * Bottom of the side nav — small square marker + "Toggle Theme" label.
 * Announces the change for screen readers only AFTER the user actually
 * clicks — never on page load — and always names the correct theme.
 */
export default function ThemeToggle() {
  const { theme, toggle } = useTheme();
  const [announcement, setAnnouncement] = useState("");

  return (
    <>
      <button
        onClick={() => {
          const next = theme === "light" ? "dark" : "light";
          toggle();
          setAnnouncement(`Switched to ${next} theme`);
        }}
        aria-label="Toggle theme"
        className="flex h-10 w-full items-center gap-2.5 rounded-lg px-3 text-sm text-charcoal transition-colors duration-150 hover:bg-surf2"
      >
        <span
          aria-hidden
          className={`inline-block h-2.5 w-2.5 rounded-[2px] transition-colors duration-300 ${
            theme === "dark" ? "bg-white" : "bg-charcoal"
          }`}
        />
        Toggle Theme
      </button>
      <div aria-live="polite" className="sr-only">
        {announcement}
      </div>
    </>
  );
}
