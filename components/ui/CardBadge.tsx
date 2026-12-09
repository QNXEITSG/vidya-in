import type { HTMLAttributes, ReactNode } from "react";

export function Card({
  className = "",
  children,
  ...rest
}: HTMLAttributes<HTMLDivElement> & { children: ReactNode }) {
  return (
    <div
      className={`rounded-lg border border-brdr bg-card transition-colors duration-fast ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
}

export type BadgeTone = "new" | "beta" | "live" | "local" | "neutral";

const TONE_CLASSES: Record<BadgeTone, string> = {
  new: "border-warning bg-hl-sand text-charcoal",
  beta: "border-brdr bg-cream text-text-s",
  live: "border-accent/50 bg-hl-sage text-charcoal",
  local: "border-teal/50 bg-hl-teal text-charcoal",
  neutral: "border-brdr bg-bg text-text-s",
};

export function Badge({
  tone = "neutral",
  title,
  className = "",
  children,
}: {
  tone?: BadgeTone;
  title?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      title={title}
      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] ${TONE_CLASSES[tone]} ${className}`}
    >
      {tone === "live" && (
        <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-success" />
      )}
      {tone === "new" && (
        <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-warning" />
      )}
      {tone === "local" && (
        <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-teal" />
      )}
      {children}
    </span>
  );
}
