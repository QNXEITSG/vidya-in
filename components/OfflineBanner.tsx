"use client";

import { useEffect, useState } from "react";
import { WifiOff, X } from "lucide-react";

export default function OfflineBanner() {
  const [offline, setOffline] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const sync = () => {
      const isOff = typeof navigator !== "undefined" && navigator.onLine === false;
      setOffline(isOff);
      if (!isOff) setDismissed(false);
    };
    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
    };
  }, []);

  if (!offline || dismissed) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      data-no-print="true"
      className="fixed bottom-4 left-1/2 z-toast flex w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 items-center justify-between gap-3 rounded-xl border border-warning/60 bg-card px-4 py-2.5 text-xs text-charcoal shadow-lg"
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <WifiOff size={14} className="shrink-0 text-saffron" aria-hidden />
        <p className="truncate sm:whitespace-normal">
          You are offline — on-device tools keep working, while server requests
          wait until connection returns.
        </p>
      </div>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        aria-label="Dismiss offline notice"
        className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-text-s hover:bg-cream hover:text-charcoal"
      >
        <X size={14} aria-hidden />
      </button>
    </div>
  );
}
