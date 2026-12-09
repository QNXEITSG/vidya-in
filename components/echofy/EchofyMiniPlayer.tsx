"use client";

/**
 * Floating mini-player — appears on every page (except /echofy itself,
 * which has the full player) while a track is loaded.
 */

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChevronUp,
  Heart,
  Music2,
  Pause,
  Play,
  Radio,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useEchofyPlayer } from "./EchofyPlayerProvider";
import SafeImage from "@/components/SafeImage";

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
    muted,
    volume,
    jam,
    jamRole,
    canControlPlayback,
    toggle,
    next,
    prev,
    seek,
    toggleMute,
    isLiked,
    toggleLike,
    close,
  } = useEchofyPlayer();
  const pathname = usePathname();

  if (!current || pathname === "/sangeet" || pathname === "/echofy") return null;

  const pct = duration > 0 ? Math.min(100, (position / duration) * 100) : 0;
  const liked = isLiked(current.videoId);

  return (
    <div
      data-no-print="true"
      className="msg-in fixed bottom-4 left-4 right-4 z-toast overflow-hidden rounded-2xl border border-brdr bg-card shadow-lg md:left-auto md:w-[410px]"
      role="region"
      aria-label="Sangeet mini player"
    >
      {jam && (
        <div className="flex items-center justify-between border-b border-brdr bg-cream px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-charcoal">
          <span className="inline-flex items-center gap-1.5 text-sage">
            <Radio size={11} />
            Jam {jam.code} · {jam.members.length}/{jam.maxMembers}
          </span>
          <span className="text-text-s">
            {jamRole === "host" ? "You are host" : "Synced to host"}
          </span>
        </div>
      )}

      <div className="flex items-center gap-3 p-3">
        <div className="aspect-square h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-cream">
          <SafeImage
            src={current.thumbnail}
            alt=""
            className="h-full w-full object-cover"
            fallback={
              <div className="flex h-full w-full items-center justify-center text-sage">
                <Music2 size={18} aria-hidden />
              </div>
            }
          />
        </div>

        <div className="min-w-0 flex-1">
          <p
            className="truncate text-[13px] font-bold text-charcoal"
            title={current.title}
          >
            {current.title}
          </p>
          <p className="truncate text-[11px] text-text-s">{current.artist}</p>
        </div>

        <div className="flex shrink-0 items-center gap-0.5">
          <button
            onClick={() => toggleLike(current)}
            aria-label={liked ? "Unlike" : "Like"}
            className={`rounded-full p-1.5 transition-colors hover:bg-surf2 ${
              liked ? "text-saffron" : "text-text-s"
            }`}
          >
            <Heart size={15} fill={liked ? "currentColor" : "none"} />
          </button>
          <button
            onClick={toggleMute}
            aria-label={muted || volume === 0 ? "Unmute" : "Mute"}
            className="hidden rounded-full p-1.5 text-text-s transition-colors hover:bg-surf2 hover:text-charcoal sm:inline-flex"
          >
            {muted || volume === 0 ? (
              <VolumeX size={15} />
            ) : (
              <Volume2 size={15} />
            )}
          </button>
          <button
            onClick={prev}
            disabled={!canControlPlayback}
            aria-label="Previous"
            className="rounded-full p-1.5 text-charcoal transition-colors hover:bg-surf2 disabled:cursor-not-allowed disabled:opacity-35"
          >
            <SkipBack size={16} />
          </button>
          <button
            onClick={toggle}
            disabled={!canControlPlayback}
            aria-label={isPlaying ? "Pause" : "Play"}
            className="mx-0.5 rounded-full bg-sage p-2 text-white transition-colors hover:bg-sage-dk disabled:cursor-not-allowed disabled:opacity-45"
          >
            {isPlaying ? (
              <Pause size={16} />
            ) : (
              <Play size={16} className="ml-0.5" />
            )}
          </button>
          <button
            onClick={next}
            disabled={!canControlPlayback}
            aria-label="Next"
            className="rounded-full p-1.5 text-charcoal transition-colors hover:bg-surf2 disabled:cursor-not-allowed disabled:opacity-35"
          >
            <SkipForward size={16} />
          </button>
        </div>

        <div className="flex shrink-0 flex-col gap-0.5">
          <Link
            href="/sangeet"
            aria-label="Open Sangeet"
            className="rounded-full p-1 text-text-s transition-colors hover:bg-surf2 hover:text-charcoal"
          >
            <ChevronUp size={15} />
          </Link>
          {canControlPlayback && (
            <button
              onClick={close}
              aria-label="Stop playback"
              className="rounded-full p-1 text-text-s transition-colors hover:bg-surf2 hover:text-charcoal"
            >
              <X size={15} />
            </button>
          )}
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
            disabled={!canControlPlayback}
            onChange={(e) => seek(Number(e.target.value))}
            aria-label="Seek"
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
          />
          <div
            className="h-full rounded-full bg-sage transition-[width] duration-150"
            style={{ width: `${pct}%` }}
          />
        </div>
        <span className="w-8 shrink-0 text-[10px] tabular-nums text-text-s">
          {fmt(duration)}
        </span>
      </div>
    </div>
  );
}
