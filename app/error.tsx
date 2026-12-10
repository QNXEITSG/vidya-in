"use client";

import Link from "next/link";
import { useEffect } from "react";
import { reportClientError } from "@/lib/observability/errors";

export default function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    reportClientError(error, "boundary");
    console.error("[route-error]", error?.message || "Unexpected render error");
  }, [error]);

  return (
    <section className="flex min-h-[75vh] flex-col justify-center px-6 py-20 md:px-12">
      <div className="mx-auto w-full max-w-prose rounded-xl border border-brdr bg-card p-6 md:p-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-saffron">
          Something went wrong
        </p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-charcoal md:text-3xl">
          This page hit an unexpected error.
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-text-s">
          Your local browser data stays safe on your device. Try reloading this
          view or head back to the VIDYA home page.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => {
              reset();
              window.location.reload();
            }}
            className="btn-primary"
          >
            Reload page
          </button>
          <Link href="/" className="btn-secondary">
            Return Home →
          </Link>
        </div>
      </div>
    </section>
  );
}
