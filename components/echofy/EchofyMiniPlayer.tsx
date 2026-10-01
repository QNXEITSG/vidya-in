"use client";

/**
 * Floating mini-player — appears on every page (except /echofy itself,
 * which has the full player) while a track is loaded. Music keeps playing
 * through navigation; this bar just keeps the controls one tap away.
 */

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChevronUp,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  X,
} from "lucide-react";
import { useEchofyPlayer } from "./EchofyPlayerProvider";

const fmt = (s: number) => {
  if (!Number.isFinite(s) || s < 0) return "0:00";
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, "0")}`;
};

export default function EchofyMiniPlayer() {
  const {
    current,
    isPlaying,
    position,
    duration,
    toggle,
    next,
    prev,
    seek,
    close,
  } = useEchofyPlayer();
  const pathname = usePathname();

  // the full player UI lives at /echofy — no mini bar there
  if (!current || pathname === "/echofy") return null;

  const pct = duration > 0 ? Math.min(100, (position / duration) * 100) : 0;

  return (
    <div
      className="fixed bottom-4 right-4 z-50 w-[min(calc(100vw-2rem),26rem)] overflow-hidden rounded-2xl border border-brdr bg-card shadow-[0_12px_32px_rgba(0,0,0,0.18)] msg-in"
      role="region"
      aria-label="Echofy mini player"
    >
      <div className="flex items-center gap-3 p-3">
        <img
          src={current.thumbnail}
          alt=""
          className="h-11 w-11 shrink-0 rounded-lg object-cover"
        />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-bold text-charcoal" title={current.title}>
            {current.title}
          </p>
          <p className="truncate text-[11px] text-text-s">{current.artist}</p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button
            onClick={prev}
            aria-label="Previous"
            className="rounded-full p-1.5 text-charcoal transition-colors hover:bg-surf2"
          >
            <SkipBack size={16} />
          </button>
          <button
            onClick={toggle}
            aria-label={isPlaying ? "Pause" : "Play"}
            className="rounded-full bg-sage p-2 text-white transition-colors hover:bg-sage-dk"
          >
            {isPlaying ? <Pause size={16} /> : <Play size={16} className="ml-0.5" />}
          </button>
          <button
            onClick={next}
            aria-label="Next"
            className="rounded-full p-1.5 text-charcoal transition-colors hover:bg-surf2"
          >
            <SkipForward size={16} />
          </button>
        </div>
        <div className="flex shrink-0 flex-col gap-1">
          <Link
            href="/echofy"
            aria-label="Open Echofy"
            className="rounded-full p-1.5 text-text-s transition-colors hover:bg-surf2 hover:text-charcoal"
          >
            <ChevronUp size={15} />
          </Link>
          <button
            onClick={close}
            aria-label="Stop playback"
            className="rounded-full p-1.5 text-text-s transition-colors hover:bg-surf2 hover:text-charcoal"
          >
            <X size={15} />
          </button>
        </div>
      </div>
      <div className="flex items-center gap-2 px-3 pb-2.5">
        <span className="w-8 shrink-0 text-right text-[10px] tabular-nums text-text-s">
          {fmt(position)}
        </span>
        <div className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-surf2">
          <input
            type="range"
            min={0}
            max={Math.floor(duration) || 0}
            value={Math.floor(position)}
            onChange={(e) => seek(Number(e.target.value))}
            aria-label="Seek"
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          />
          <div className="h-full rounded-full bg-sage" style={{ width: `${pct}%` }} />
        </div>
        <span className="w-8 shrink-0 text-[10px] tabular-nums text-text-s">
          {fmt(duration)}
        </span>
      </div>
    </div>
  );
}
