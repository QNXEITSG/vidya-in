"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

/**
 * Navigation feedback (Stage 2 · B5):
 * - Slim progress bar at the top edge during client-side route transitions.
 * - Restores top scroll cleanly unless an anchor hash is present.
 * - Moves keyboard focus to the new page's h1 (or #main-content) and
 *   announces the resolved document title in a polite live region.
 */
export default function NavigationFeedback() {
  const pathname = usePathname();
  const isFirstMount = useRef(true);
  const [navState, setNavState] = useState<"idle" | "loading" | "done">("idle");
  const [announcement, setAnnouncement] = useState("");

  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      return;
    }

    setNavState("loading");

    const t1 = window.setTimeout(() => {
      setNavState("done");

      if (!window.location.hash) {
        window.scrollTo({ top: 0, behavior: "auto" });
      }

      const h1 = document.querySelector<HTMLElement>("main h1");
      const main = document.getElementById("main-content");
      const target = h1 ?? main;
      if (target) {
        if (!target.hasAttribute("tabindex")) {
          target.setAttribute("tabindex", "-1");
        }
        target.focus({ preventScroll: true });
      }

      const pageTitle = document.title || pathname || "VIDYA";
      setAnnouncement(`Navigated to ${pageTitle}`);
    }, 60);

    const t2 = window.setTimeout(() => {
      setNavState("idle");
    }, 340);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [pathname]);

  return (
    <>
      <div
        aria-hidden
        data-no-print="true"
        className={`pointer-events-none fixed left-0 right-0 top-0 z-skip h-[2px] origin-left bg-accent transition-all duration-base ease-tactile ${
          navState === "loading"
            ? "scale-x-75 opacity-100"
            : navState === "done"
              ? "scale-x-100 opacity-0"
              : "scale-x-0 opacity-0"
        }`}
      />
      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {announcement}
      </div>
    </>
  );
}
