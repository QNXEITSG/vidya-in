"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { trackEvent, trackWebVital } from "@/lib/observability/analytics";

/**
 * Observes real-user LCP, CLS, and INP using standard PerformanceObserver APIs
 * (zero third-party bundle overhead) and records privacy-safe page views.
 */
export default function WebVitalsReporter() {
  const pathname = usePathname();

  useEffect(() => {
    trackEvent("page_view", pathname || "/");
  }, [pathname]);

  useEffect(() => {
    if (typeof window === "undefined" || typeof PerformanceObserver === "undefined") {
      return;
    }
    const route = window.location.pathname || "/";
    let clsValue = 0;
    let lcpValue = 0;
    let inpValue = 0;

    const observers: PerformanceObserver[] = [];

    try {
      const lcpObs = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const last = entries[entries.length - 1];
        if (last) lcpValue = last.startTime;
      });
      lcpObs.observe({ type: "largest-contentful-paint", buffered: true });
      observers.push(lcpObs);
    } catch {
      // unsupported entryType
    }

    try {
      const clsObs = new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as Array<PerformanceEntry & { value?: number; hadRecentInput?: boolean }>) {
          if (!entry.hadRecentInput && typeof entry.value === "number") {
            clsValue += entry.value;
          }
        }
      });
      clsObs.observe({ type: "layout-shift", buffered: true });
      observers.push(clsObs);
    } catch {
      // unsupported entryType
    }

    try {
      const inpObs = new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as Array<PerformanceEntry & { duration?: number }>) {
          if (typeof entry.duration === "number" && entry.duration > inpValue) {
            inpValue = entry.duration;
          }
        }
      });
      inpObs.observe({ type: "event", buffered: true });
      observers.push(inpObs);
    } catch {
      // unsupported entryType
    }

    const flush = () => {
      if (lcpValue > 0) trackWebVital("LCP", lcpValue, route);
      if (clsValue > 0) trackWebVital("CLS", clsValue, route);
      if (inpValue > 0) trackWebVital("INP", inpValue, route);
    };

    const onVisChange = () => {
      if (document.visibilityState === "hidden") flush();
    };
    document.addEventListener("visibilitychange", onVisChange);

    return () => {
      flush();
      document.removeEventListener("visibilitychange", onVisChange);
      for (const o of observers) o.disconnect();
    };
  }, []);

  return null;
}
