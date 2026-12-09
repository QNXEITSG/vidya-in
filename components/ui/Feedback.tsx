import type { ReactNode } from "react";
import { AlertTriangle, CheckCircle2, Info, XCircle } from "lucide-react";

export function Skeleton({
  className = "h-4 w-full",
}: {
  className?: string;
}) {
  return (
    <div
      aria-hidden
      className={`animate-pulse rounded-md bg-surf2 motion-reduce:animate-none ${className}`}
    />
  );
}

export function EmptyState({
  title,
  description,
  action,
  icon,
  className = "",
}: {
  title: string;
  description: string;
  action?: ReactNode;
  icon?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-xl border border-dashed border-brdr bg-card px-6 py-10 text-center ${className}`}
    >
      {icon && <div className="mb-3 text-text-s">{icon}</div>}
      <p className="text-base font-semibold text-charcoal">{title}</p>
      <p className="mt-1.5 max-w-md text-sm text-text-s">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({
  title = "Something went wrong",
  message,
  onRetry,
  retryLabel = "Retry",
  className = "",
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
  className?: string;
}) {
  return (
    <div
      role="alert"
      className={`flex flex-wrap items-start justify-between gap-4 rounded-xl border border-danger/45 bg-danger-bg px-4 py-3.5 text-sm text-danger ${className}`}
    >
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{title}</p>
        <p className="mt-0.5 text-sm opacity-95">{message}</p>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex min-h-[38px] shrink-0 items-center rounded-full border border-danger/45 bg-bg px-4 font-mono text-xs font-semibold text-charcoal transition-colors hover:bg-cream"
        >
          {retryLabel}
        </button>
      )}
    </div>
  );
}

export type BannerTone = "info" | "success" | "warning" | "danger";

const BANNER_STYLE: Record<BannerTone, { cls: string; icon: ReactNode }> = {
  info: {
    cls: "border-brdr bg-cream text-charcoal",
    icon: <Info size={16} className="shrink-0 text-accent" aria-hidden />,
  },
  success: {
    cls: "border-success/45 bg-hl-sage text-charcoal",
    icon: <CheckCircle2 size={16} className="shrink-0 text-success" aria-hidden />,
  },
  warning: {
    cls: "border-warning/50 bg-hl-sand text-charcoal",
    icon: <AlertTriangle size={16} className="shrink-0 text-warning" aria-hidden />,
  },
  danger: {
    cls: "border-danger/50 bg-danger-bg text-danger",
    icon: <XCircle size={16} className="shrink-0 text-danger" aria-hidden />,
  },
};

export function Banner({
  tone = "info",
  title,
  action,
  children,
  className = "",
}: {
  tone?: BannerTone;
  title?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const s = BANNER_STYLE[tone];
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={`flex flex-wrap items-start justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${s.cls} ${className}`}
    >
      <div className="flex min-w-0 flex-1 items-start gap-2.5">
        <span className="mt-0.5">{s.icon}</span>
        <div className="min-w-0 flex-1">
          {title && <p className="font-semibold">{title}</p>}
          <div>{children}</div>
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function ProgressBar({
  value,
  max = 100,
  label,
  className = "",
}: {
  value: number;
  max?: number;
  label: string;
  className?: string;
}) {
  const pct = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  return (
    <div className={className}>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={Math.round(value)}
        className="h-2 w-full overflow-hidden rounded-full bg-surf2"
      >
        <div
          className="h-full rounded-full bg-accent transition-[width] duration-base ease-tactile"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
