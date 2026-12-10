"use client";

import { useEffect } from "react";
import { reportClientError } from "@/lib/observability/errors";
import { useToast } from "@/components/ui/Toast";

/**
 * Global runtime error & unhandled rejection guard (Stage 2 · H2).
 * Reports sanitized errors to the error adapter and notifies the visitor cleanly
 * instead of silently failing.
 */
export default function GlobalErrorListeners() {
  const { showToast } = useToast();

  useEffect(() => {
    const onError = (event: ErrorEvent) => {
      if (!event.error && !event.message) return;
      reportClientError(event.error ?? event.message, "window_error");
      showToast({ message: "Unexpected background error — some controls may need a reload.", tone: "danger" });
    };

    const onRejection = (event: PromiseRejectionEvent) => {
      reportClientError(event.reason, "unhandled_rejection");
      showToast({ message: "An async action failed — please retry.", tone: "danger" });
    };

    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    return () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, [showToast]);

  return null;
}
