"use client";

/** Current year, rendered client-side so a static prerender never goes stale. */
export default function FooterYear() {
  return <>{new Date().getFullYear()}</>;
}
