"use client";

/**
 * ECHOFY — VIDYA's Audio Intelligence music player with "Start a Jam":
 * 6-digit code live listening rooms (max 4 participants), creator-only playback
 * controls, and automatic real-time timestamp synchronization.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Check,
  ChevronLeft,
  Copy,
  Crown,
  Heart,
  ListMusic,
  Loader2,
  Lock,
  Music2,
  Pause,
  Play,
  Radio,
  Repeat,
  Repeat1,
  RotateCcw,
  RotateCw,
  Search,
  Share2,
  Shuffle,
  SkipBack,
  SkipForward,
  Trash2,
  Users,
  Volume1,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { COPY } from "@/data/copy";
import type {
  EchofyBrowseResult,
  EchofyCollection,
  EchofySearchResults,
  EchofyShelf,
  EchofyTrack,
} from "@/lib/echofy/types";
import { useEchofyPlayer } from "./EchofyPlayerProvider";
import SafeImage from "@/components/SafeImage";

const fmt = (s: number) => {
  if (!Number.isFinite(s) || s < 0) return "0:00";
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, "0")}`;
};

async function postJson<T>(
  url: string,
  body: unknown,
  signal?: AbortSignal,
): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });
  if (!res.ok) {
    const data = (await res.json().catch(() => null)) as {
      error?: string;
    } | null;
    throw new Error(data?.error ?? "Something went wrong. Please try again.");
  }
  return (await res.json()) as T;
}

type View =
  | { type: "home" }
  | { type: "search" }
  | { type: "collection"; data: EchofyBrowseResult };

function ShelfRow({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="min-w-0">
      <h2 className="mb-3 text-sm font-bold uppercase tracking-[0.12em] text-charcoal">
        {title}
      </h2>
      <div className="-mx-1 flex gap-4 overflow-x-auto px-1 pb-3 [scrollbar-color:var(--border)_transparent] [scrollbar-width:thin]">
        {children}
      </div>
    </section>
  );
}

function TrackCard({
  track,
  onPlay,
  playing,
}: {
  track: EchofyTrack;
  onPlay: () => void;
  playing: boolean;
}) {
  return (
    <button
      onClick={onPlay}
      className="group flex w-40 shrink-0 flex-col overflow-hidden rounded-xl border border-brdr bg-card text-left transition-colors duration-150 hover:border-text-s sm:w-44"
    >
      <div className="relative aspect-square w-full overflow-hidden bg-cream">
        <SafeImage
          src={track.thumbnail}
          alt=""
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          loading="lazy"
          fallback={
            <div className="flex h-full w-full items-center justify-center text-sage">
              <Music2 size={28} aria-hidden />
            </div>
          }
        />
        <span
          className={`absolute bottom-2 right-2 flex h-9 w-9 items-center justify-center rounded-full bg-charcoal text-bg transition-opacity ${
            playing ? "opacity-100" : "opacity-0 group-hover:opacity-100"
          }`}
        >
          {playing ? (
            <Pause size={15} />
          ) : (
            <Play size={15} className="ml-0.5" />
          )}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-3">
        <p
          className="truncate text-[13px] font-bold text-charcoal"
          title={track.title}
        >
          {track.title}
        </p>
        <p className="mt-0.5 truncate text-[11px] text-text-s">
          {track.artist}
        </p>
      </div>
    </button>
  );
}

function CollectionCard({
  item,
  onOpen,
}: {
  item: EchofyCollection;
  onOpen: () => void;
}) {
  return (
    <button
      onClick={onOpen}
      className="group flex w-40 shrink-0 flex-col overflow-hidden rounded-xl border border-brdr bg-card text-left transition-colors duration-150 hover:border-text-s sm:w-44"
    >
      <div className="aspect-square w-full overflow-hidden bg-cream">
        <SafeImage
          src={item.thumbnail}
          alt=""
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          loading="lazy"
          fallback={
            <div className="flex h-full w-full items-center justify-center text-sage">
              <ListMusic size={28} aria-hidden />
            </div>
          }
        />
      </div>
      <div className="flex flex-1 flex-col p-3">
        <p
          className="truncate text-[13px] font-bold text-charcoal"
          title={item.title}
        >
          {item.title}
        </p>
        <p className="mt-0.5 truncate text-[11px] capitalize text-text-s">
          {item.kind} · {item.subtitle || "YouTube Music"}
        </p>
      </div>
    </button>
  );
}

function TrackRow({
  track,
  position,
  onPlay,
  playing,
  onRemove,
}: {
  track: EchofyTrack;
  position?: number;
  onPlay: () => void;
  playing: boolean;
  onRemove?: () => void;
}) {
  const { isLiked, toggleLike } = useEchofyPlayer();
  const liked = isLiked(track.videoId);
  return (
    <div
      className={`group flex items-center gap-3 rounded-xl border px-3 py-2 transition-colors ${
        playing
          ? "border-sage bg-cream"
          : "border-transparent hover:border-brdr hover:bg-cream"
      }`}
    >
      <button
        onClick={onPlay}
        aria-label={`Play ${track.title}`}
        className="flex min-w-0 flex-1 items-center gap-3 text-left"
      >
        {position !== undefined && (
          <span className="w-5 shrink-0 text-center text-xs tabular-nums text-text-s">
            {playing ? <Pause size={13} className="ml-1" /> : position}
          </span>
        )}
        <div className="aspect-square h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-cream">
          <SafeImage
            src={track.thumbnail}
            alt=""
            className="h-full w-full object-cover"
            loading="lazy"
            fallback={
              <div className="flex h-full w-full items-center justify-center text-sage">
                <Music2 size={16} aria-hidden />
              </div>
            }
          />
        </div>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13px] font-semibold text-charcoal">
            {track.title}
          </span>
          <span className="block truncate text-[11px] text-text-s">
            {track.artist}
            {track.album ? ` · ${track.album}` : ""}
          </span>
        </span>
      </button>
      <button
        onClick={() => toggleLike(track)}
        aria-label={liked ? "Unlike" : "Like"}
        className={`shrink-0 rounded-full p-1.5 transition-colors hover:bg-surf2 ${
          liked ? "text-saffron" : "text-disabled"
        }`}
      >
        <Heart size={15} fill={liked ? "currentColor" : "none"} />
      </button>
      {track.duration && (
        <span className="w-10 shrink-0 text-right text-[11px] tabular-nums text-text-s">
          {track.duration}
        </span>
      )}
      {onRemove && (
        <button
          onClick={onRemove}
          aria-label={`Remove ${track.title} from queue`}
          className="shrink-0 rounded-full p-1.5 text-text-s transition-colors hover:bg-surf2 hover:text-charcoal"
        >
          <X size={14} />
        </button>
      )}
    </div>
  );
}

function Spinner({ label }: { label: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-text-s">
      <Loader2 size={18} className="animate-spin" />
      <span className="text-sm">{label}</span>
    </div>
  );
}

function ErrorCard({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="mx-auto max-w-md rounded-2xl border border-brdr bg-card p-6 text-center">
      <p className="text-sm font-semibold text-charcoal">{message}</p>
      <button onClick={onRetry} className="btn-secondary mt-4">
        Try again
      </button>
    </div>
  );
}

function EmptyCard({ message }: { message: string }) {
  return (
    <div className="mx-auto max-w-md rounded-2xl border border-dashed border-brdr bg-card p-6 text-center">
      <Music2 size={22} className="mx-auto text-sage" />
      <p className="mt-2 text-sm text-text-s">{message}</p>
    </div>
  );
}

function VolumeButtonIcon({ muted, volume }: { muted: boolean; volume: number }) {
  if (muted || volume === 0) return <VolumeX size={17} />;
  if (volume < 50) return <Volume1 size={17} />;
  return <Volume2 size={17} />;
}

export default function EchofyApp() {
  const player = useEchofyPlayer();
  const [view, setView] = useState<View>({ type: "home" });
  const [query, setQuery] = useState("");
  const [shelves, setShelves] = useState<EchofyShelf[] | null>(null);
  const [results, setResults] = useState<EchofySearchResults | null>(null);
  const [collection, setCollection] = useState<EchofyBrowseResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showQueue, setShowQueue] = useState(false);
  const [searchNonce, setSearchNonce] = useState(0);
  const requestId = useRef(0);

  // Jam UI state
  const [jamPanelOpen, setJamPanelOpen] = useState(false);
  const [jamName, setJamName] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [codeCopied, setCodeCopied] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const jamParam = params.get("jam")?.replace(/\D/g, "").slice(0, 6);
    if (jamParam && jamParam.length === 6) {
      setJoinCode(jamParam);
      setJamPanelOpen(true);
    }
  }, []);

  const loadHome = useCallback(async () => {
    const id = ++requestId.current;
    setLoading(true);
    setError(null);
    setShelves(null);
    try {
      const data = await postJson<{ shelves: EchofyShelf[] }>(
        "/api/echofy/home",
        {},
      );
      if (id === requestId.current) setShelves(data.shelves);
    } catch (err) {
      if (id === requestId.current) setError((err as Error).message);
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (view.type === "home") void loadHome();
  }, [view.type, loadHome]);

  useEffect(() => {
    if (view.type !== "search") return;
    const q = query.trim();
    if (!q) {
      setResults(null);
      setError(null);
      setLoading(false);
      return;
    }
    const id = ++requestId.current;
    const ac = new AbortController();
    setLoading(true);
    setError(null);
    const timer = window.setTimeout(async () => {
      try {
        const data = await postJson<EchofySearchResults>(
          "/api/echofy/search",
          { query: q },
          ac.signal,
        );
        if (id === requestId.current) setResults(data);
      } catch (err) {
        if ((err as Error).name === "AbortError") return;
        if (id === requestId.current) {
          setError((err as Error).message);
          setResults(null);
        }
      } finally {
        if (id === requestId.current) setLoading(false);
      }
    }, 450);
    return () => {
      window.clearTimeout(timer);
      ac.abort();
    };
  }, [query, view.type, searchNonce]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (!player.current) return;
      if (e.code === "Space" && player.canControlPlayback) {
        e.preventDefault();
        player.toggle();
      } else if (e.key === "ArrowLeft" && player.canControlPlayback) {
        e.preventDefault();
        player.seekBy(-10);
      } else if (e.key === "ArrowRight" && player.canControlPlayback) {
        e.preventDefault();
        player.seekBy(10);
      } else if (e.key.toLowerCase() === "m") {
        e.preventDefault();
        player.toggleMute();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [player]);

  const openCollection = useCallback(async (item: EchofyCollection) => {
    if (!item.browseId || item.kind === "artist") return;
    const id = ++requestId.current;
    setLoading(true);
    setError(null);
    setCollection(null);
    setView({
      type: "collection",
      data: {
        title: item.title,
        subtitle: item.subtitle,
        thumbnail: item.thumbnail,
        kind: item.kind,
        tracks: [],
      },
    });
    try {
      const data = await postJson<EchofyBrowseResult>("/api/echofy/browse", {
        browseId: item.browseId,
      });
      if (id === requestId.current) {
        setCollection(data);
        setView({ type: "collection", data });
      }
    } catch (err) {
      if (id === requestId.current) {
        setError((err as Error).message);
        setView({ type: "home" });
      }
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, []);

  const playShelf = (tracks: EchofyTrack[], start: number) => {
    if (tracks[start]) player.playTrack(tracks[start], tracks);
  };

  const playCollection = (data: EchofyBrowseResult) => {
    if (data.tracks.length) player.playTrack(data.tracks[0], data.tracks);
  };

  const loadRadio = useCallback(async () => {
    if (!player.current || !player.canControlPlayback) return;
    try {
      const data = await postJson<{ queue: EchofyTrack[] }>(
        "/api/echofy/browse",
        {
          videoId: player.current.videoId,
        },
      );
      if (data.queue.length) {
        const rest = data.queue.filter(
          (t) => t.videoId !== player.current?.videoId,
        );
        player.playTrack(player.current, [player.current, ...rest]);
      }
    } catch {
      /* best effort */
    }
  }, [player]);

  const handleStartJam = async () => {
    const code = await player.startJam(jamName);
    if (code) {
      setJamPanelOpen(false);
    }
  };

  const handleJoinJam = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await player.joinJam(joinCode, jamName);
    if (ok) {
      setJoinCode("");
      setJamPanelOpen(false);
    }
  };

  const copyJamCode = async () => {
    if (!player.jam?.code) return;
    try {
      await navigator.clipboard.writeText(player.jam.code);
      setCodeCopied(true);
      window.setTimeout(() => setCodeCopied(false), 1800);
    } catch {
      // clipboard unavailable
    }
  };

  const shareJam = async () => {
    if (!player.jam?.code || typeof window === "undefined") return;
    const url = `${window.location.origin}/sangeet?jam=${player.jam.code}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Join my Sangeet Jam (${player.jam.code})`,
          text: `Listen together on Sangeet with Jam code ${player.jam.code}`,
          url,
        });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setShareCopied(true);
      window.setTimeout(() => setShareCopied(false), 1800);
    } catch {
      // clipboard unavailable
    }
  };

  const hasPlayer = !!player.current;
  const pct =
    player.duration > 0
      ? Math.min(100, (player.position / player.duration) * 100)
      : 0;
  const isListener = player.jamRole === "listener";

  return (
    <div className="px-6 pb-48 pt-20 md:px-12 md:pt-16">
      <div className="mx-auto w-full max-w-content">
        {/* Header aligned with site max-w-content proportions */}
        <header className="mb-7 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-brdr bg-card text-charcoal">
              <Music2 size={20} />
            </span>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-charcoal md:text-3xl">
                SANGEET
              </h1>
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-text-s">
                VIDYA · Audio Intelligence
              </p>
            </div>
          </div>

          <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center lg:max-w-2xl lg:justify-end">
            <div className="flex-1 lg:max-w-sm">
              {view.type === "collection" ? (
                <button
                  onClick={() => setView({ type: "home" })}
                  className="btn-ghost gap-1.5"
                >
                  <ChevronLeft size={16} /> Back to home
                </button>
              ) : (
                <div className="relative">
                  <Search
                    size={16}
                    className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-text-s"
                  />
                  <input
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      if (view.type !== "search") setView({ type: "search" });
                    }}
                    onFocus={() =>
                      view.type === "home" && setView({ type: "search" })
                    }
                    onKeyDown={(e) =>
                      e.key === "Escape" &&
                      (setQuery(""), setView({ type: "home" }))
                    }
                    placeholder="Search songs, artists, albums…"
                    aria-label="Search YouTube Music"
                    className="h-11 w-full rounded-full border border-brdr bg-card pl-10 pr-10 text-sm text-charcoal placeholder:text-disabled focus:border-sage focus:outline-none"
                  />
                  {query && (
                    <button
                      onClick={() => {
                        setQuery("");
                        setView({ type: "home" });
                      }}
                      aria-label="Clear search"
                      className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full px-2 py-0.5 text-lg leading-none text-text-s hover:bg-surf2"
                    >
                      ×
                    </button>
                  )}
                </div>
              )}
            </div>

            {!player.jam ? (
              <button
                type="button"
                onClick={() => {
                  player.clearJamError();
                  setJamPanelOpen((v) => !v);
                }}
                className={`inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full border px-4 text-sm font-semibold transition-all duration-150 ${
                  jamPanelOpen
                    ? "border-sage bg-sage text-white"
                    : "border-sage bg-card text-charcoal hover:bg-sage hover:text-white"
                }`}
              >
                <Radio size={16} />
                <span>Start a Jam</span>
              </button>
            ) : (
              <div className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full border border-sage bg-hl-sage px-4 text-xs font-bold uppercase tracking-[0.1em] text-charcoal">
                <Radio size={14} className="text-sage" />
                <span>
                  Jam {player.jam.code} · {player.jam.members.length}/
                  {player.jam.maxMembers}
                </span>
              </div>
            )}
          </div>
        </header>

        {/* JAM ERROR NOTICE */}
        {player.jamError && (
          <div className="mb-5 flex items-center justify-between gap-3 rounded-2xl border border-brdr bg-[var(--err-bg)] px-4 py-3 text-sm font-medium text-[var(--err-text)]">
            <span>{player.jamError}</span>
            <button
              type="button"
              onClick={player.clearJamError}
              aria-label="Dismiss Jam message"
              className="rounded-full p-1 opacity-75 hover:opacity-100"
            >
              <X size={15} />
            </button>
          </div>
        )}

        {/* START / JOIN JAM PANEL */}
        {!player.jam && jamPanelOpen && (
          <section
            aria-label="Start or join a Jam"
            className="mb-8 rounded-xl border border-brdr bg-card p-5 md:p-6"
          >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-charcoal">
                  Listen together in a Jam
                </h2>
                <p className="text-xs text-text-s">
                  Create a 6-digit Jam code (max 4 people). Only the creator
                  controls playback, and every listener matches your exact song
                  timestamp.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setJamPanelOpen(false)}
                aria-label="Close Jam panel"
                className="rounded-full p-1.5 text-text-s hover:bg-surf2 hover:text-charcoal"
              >
                <X size={17} />
              </button>
            </div>

            <div className="mb-4 max-w-xs">
              <label
                htmlFor="jam-display-name"
                className="text-[11px] font-bold uppercase tracking-[0.12em] text-text-s"
              >
                Your name (optional)
              </label>
              <input
                id="jam-display-name"
                value={jamName}
                onChange={(e) => setJamName(e.target.value)}
                maxLength={24}
                placeholder="e.g. Anmol"
                className="mt-1 h-10 w-full rounded-full border border-brdr bg-card px-4 text-sm text-charcoal placeholder:text-disabled focus:border-sage focus:outline-none"
              />
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="flex flex-col justify-between rounded-xl border border-brdr bg-card p-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-hl-sage px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-charcoal">
                    <Crown size={11} /> Host a Jam
                  </span>
                  <h3 className="mt-2.5 text-base font-bold text-charcoal">
                    Create a 6-digit code
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-text-s">
                    Start a room with up to 4 people. Any track, pause, skip, or
                    seek you make updates every listener in real time.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={player.jamBusy}
                  onClick={() => void handleStartJam()}
                  className="btn-primary mt-4 w-full"
                >
                  {player.jamBusy ? "Starting…" : "Create 6-Digit Jam →"}
                </button>
              </div>

              <form
                onSubmit={handleJoinJam}
                className="flex flex-col justify-between rounded-xl border border-brdr bg-card p-4"
              >
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-cream px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-charcoal">
                    <Users size={11} /> Join a Jam
                  </span>
                  <h3 className="mt-2.5 text-base font-bold text-charcoal">
                    Enter 6-digit Jam code
                  </h3>
                  <input
                    value={joinCode}
                    onChange={(e) =>
                      setJoinCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                    }
                    inputMode="numeric"
                    maxLength={6}
                    placeholder="6-digit code (e.g. 482910)"
                    aria-label="6-digit Jam code"
                    className="mt-2.5 h-10 w-full rounded-full border border-brdr bg-bg px-4 font-mono text-sm tracking-[0.22em] text-charcoal placeholder:tracking-normal placeholder:font-sans placeholder:text-disabled focus:border-sage focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={player.jamBusy || joinCode.length !== 6}
                  className="btn-secondary mt-4 w-full disabled:cursor-not-allowed disabled:opacity-45"
                >
                  {player.jamBusy ? "Joining…" : "Join Jam →"}
                </button>
              </form>
            </div>
          </section>
        )}

        {/* ACTIVE JAM LIVE ROOM BAR */}
        {player.jam && (
          <section
            aria-label="Active Jam Session"
            className="mb-7 rounded-xl border border-sage bg-card p-4 md:p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-sage bg-hl-sage px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-sage-dk">
                  <Radio size={12} />
                  {player.jamRole === "host" ? "Hosting Jam" : "Joined Jam"}
                </span>

                <button
                  type="button"
                  onClick={() => void copyJamCode()}
                  title="Copy 6-digit Jam code"
                  className="inline-flex items-center gap-2 rounded-full border border-brdr bg-card px-3.5 py-1.5 font-mono text-sm font-bold tracking-[0.22em] text-charcoal transition-colors hover:bg-surf2"
                >
                  <span>{player.jam.code}</span>
                  {codeCopied ? (
                    <Check size={14} className="text-sage" />
                  ) : (
                    <Copy size={14} className="text-text-s" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => void shareJam()}
                  aria-label="Share Jam invite link"
                  className="inline-flex items-center gap-1.5 rounded-full border border-brdr bg-card px-3 py-1.5 text-xs font-semibold text-charcoal transition-colors hover:bg-surf2"
                >
                  <Share2 size={13} />
                  <span>{shareCopied ? "Link copied" : "Share"}</span>
                </button>

                <span className="inline-flex items-center gap-1.5 rounded-full border border-brdr bg-card px-3 py-1 text-xs font-semibold text-charcoal">
                  <Users size={13} className="text-sage" />
                  {player.jam.members.length} / {player.jam.maxMembers} in Jam
                </span>

                {player.jamConnectionState === "reconnecting" && (
                  <span
                    role="status"
                    className="inline-flex items-center gap-1 rounded-full border border-saffron bg-hl-sand px-2.5 py-1 text-xs font-semibold text-charcoal"
                  >
                    Reconnecting…
                  </span>
                )}
                {player.jamConnectionState === "offline" && (
                  <span
                    role="status"
                    className="inline-flex items-center gap-1 rounded-full border border-danger bg-[var(--err-bg)] px-2.5 py-1 text-xs font-semibold text-[var(--err-text)]"
                  >
                    Offline
                  </span>
                )}
                {player.jamSyncing && (
                  <span
                    role="status"
                    className="inline-flex items-center gap-1 rounded-full border border-sage bg-hl-sage px-2.5 py-1 text-xs font-semibold text-charcoal"
                  >
                    Syncing…
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {isListener && player.jamNeedsTapSync && (
                  <button
                    type="button"
                    onClick={player.resyncJamAudio}
                    className="btn-primary h-9 px-3 text-xs"
                  >
                    Tap to sync audio
                  </button>
                )}
                {isListener && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-brdr bg-card px-3 py-1.5 text-xs font-medium text-text-s">
                    <Lock size={12} /> Host controls playback
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => void player.leaveJam()}
                  className="btn-ghost h-9 px-3 text-xs"
                >
                  {player.jamRole === "host" ? "End Jam" : "Leave Jam"}
                </button>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-brdr pt-3">
              {player.jam.members.map((m) => (
                <span
                  key={m.id}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs ${
                    m.isHost
                      ? "border-saffron bg-hl-sand font-semibold text-charcoal"
                      : "border-brdr bg-card text-text-s"
                  }`}
                >
                  {m.isHost && <Crown size={11} className="text-saffron" />}
                  <span>
                    {m.name}
                    {m.id === player.jamMemberId ? " (you)" : ""}
                  </span>
                </span>
              ))}
              {!player.jam.track && player.jamRole === "host" && (
                <span className="ml-auto text-xs text-text-s">
                  Pick any song below to play for everyone in this Jam.
                </span>
              )}
              {!player.jam.track && isListener && (
                <span className="ml-auto text-xs text-text-s">
                  Waiting for {player.jam.hostName} to start a song…
                </span>
              )}
            </div>
          </section>
        )}

        {/* NOW PLAYING STAGE */}
        {player.current && (
          <section
            aria-label="Now Playing"
            className="mb-10 rounded-xl border border-brdr bg-card p-5 md:p-6"
          >
            <div className="grid items-center gap-6 lg:grid-cols-12">
              <div className="flex items-center gap-4 lg:col-span-5">
                <div className="aspect-square w-24 shrink-0 overflow-hidden rounded-xl border border-brdr bg-cream sm:w-28">
                  <SafeImage
                    src={player.current.thumbnail}
                    alt=""
                    className="h-full w-full object-cover"
                    fallback={
                      <div className="flex h-full w-full items-center justify-center text-sage">
                        <Music2 size={28} aria-hidden />
                      </div>
                    }
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <span className="inline-flex whitespace-nowrap rounded-full bg-hl-sage px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-charcoal">
                    {isListener ? "Jam Sync · " : "Now Playing · "}
                    {player.queue.length > 0
                      ? `${player.index + 1}/${player.queue.length}`
                      : "1/1"}
                  </span>
                  <h2
                    className="mt-2 truncate text-lg font-bold text-charcoal sm:text-xl"
                    title={player.current.title}
                  >
                    {player.current.title}
                  </h2>
                  <p className="mt-0.5 truncate text-sm text-text-s">
                    {player.current.artist}
                    {player.current.album ? ` · ${player.current.album}` : ""}
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-3 lg:col-span-7">
                <div className="flex items-center gap-3">
                  <span className="w-10 text-right text-xs tabular-nums text-text-s">
                    {fmt(player.position)}
                  </span>
                  <div className="relative h-2 flex-1 overflow-hidden rounded-full bg-surf2">
                    <input
                      type="range"
                      min={0}
                      max={Math.floor(player.duration) || 0}
                      value={Math.floor(player.position)}
                      disabled={!player.canControlPlayback}
                      onChange={(e) => player.seek(Number(e.target.value))}
                      aria-label="Seek track position"
                      className="absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
                    />
                    <div
                      className="h-full rounded-full bg-sage transition-[width] duration-150"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="w-10 text-xs tabular-nums text-text-s">
                    {fmt(player.duration)}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => player.setShuffle(!player.shuffle)}
                      disabled={!player.canControlPlayback}
                      aria-label="Shuffle"
                      className={`rounded-full p-2 transition-colors hover:bg-surf2 disabled:cursor-not-allowed disabled:opacity-35 ${
                        player.shuffle ? "bg-hl-sage text-sage-dk" : "text-charcoal"
                      }`}
                    >
                      <Shuffle size={16} />
                    </button>
                    <button
                      onClick={player.prev}
                      disabled={!player.canControlPlayback}
                      aria-label="Previous track"
                      className="rounded-full p-2 text-charcoal transition-colors hover:bg-surf2 disabled:cursor-not-allowed disabled:opacity-35"
                    >
                      <SkipBack size={18} />
                    </button>
                    <button
                      onClick={() => player.seekBy(-10)}
                      disabled={!player.canControlPlayback}
                      aria-label="Rewind 10 seconds"
                      title="Back 10s"
                      className="rounded-full p-2 text-text-s transition-colors hover:bg-surf2 hover:text-charcoal disabled:cursor-not-allowed disabled:opacity-35"
                    >
                      <RotateCcw size={15} />
                    </button>
                    <button
                      onClick={player.toggle}
                      disabled={!player.canControlPlayback}
                      aria-label={player.isPlaying ? "Pause" : "Play"}
                      className="mx-1 flex h-11 w-11 items-center justify-center rounded-full bg-sage text-white shadow transition-colors hover:bg-sage-dk disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      {player.isPlaying ? (
                        <Pause size={20} />
                      ) : (
                        <Play size={20} className="ml-0.5" />
                      )}
                    </button>
                    <button
                      onClick={() => player.seekBy(10)}
                      disabled={!player.canControlPlayback}
                      aria-label="Forward 10 seconds"
                      title="Forward 10s"
                      className="rounded-full p-2 text-text-s transition-colors hover:bg-surf2 hover:text-charcoal disabled:cursor-not-allowed disabled:opacity-35"
                    >
                      <RotateCw size={15} />
                    </button>
                    <button
                      onClick={player.next}
                      disabled={!player.canControlPlayback}
                      aria-label="Next track"
                      className="rounded-full p-2 text-charcoal transition-colors hover:bg-surf2 disabled:cursor-not-allowed disabled:opacity-35"
                    >
                      <SkipForward size={18} />
                    </button>
                    <button
                      onClick={player.cycleRepeat}
                      disabled={!player.canControlPlayback}
                      aria-label={`Repeat: ${player.repeat}`}
                      className={`rounded-full p-2 transition-colors hover:bg-surf2 disabled:cursor-not-allowed disabled:opacity-35 ${
                        player.repeat !== "off"
                          ? "bg-hl-sage text-sage-dk"
                          : "text-charcoal"
                      }`}
                    >
                      {player.repeat === "one" ? (
                        <Repeat1 size={16} />
                      ) : (
                        <Repeat size={16} />
                      )}
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1.5 rounded-full border border-brdr bg-card px-2.5 py-1">
                      <button
                        onClick={player.toggleMute}
                        aria-label={
                          player.muted || player.volume === 0
                            ? "Unmute"
                            : "Mute"
                        }
                        className="text-charcoal transition-colors hover:text-sage"
                      >
                        <VolumeButtonIcon
                          muted={player.muted}
                          volume={player.volume}
                        />
                      </button>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={player.muted ? 0 : player.volume}
                        onChange={(e) =>
                          player.setVolume(Number(e.target.value))
                        }
                        aria-label="Volume"
                        className="h-1.5 w-20 cursor-pointer accent-[var(--sage)]"
                      />
                    </div>
                    <button
                      onClick={() => player.toggleLike(player.current!)}
                      aria-label={
                        player.isLiked(player.current.videoId)
                          ? "Unlike"
                          : "Like"
                      }
                      className={`rounded-full border border-brdr bg-card p-2 transition-colors hover:bg-surf2 ${
                        player.isLiked(player.current.videoId)
                          ? "text-saffron"
                          : "text-charcoal"
                      }`}
                    >
                      <Heart
                        size={16}
                        fill={
                          player.isLiked(player.current.videoId)
                            ? "currentColor"
                            : "none"
                        }
                      />
                    </button>
                    <button
                      onClick={() => setShowQueue((v) => !v)}
                      aria-label="Toggle queue"
                      className={`inline-flex items-center gap-1.5 rounded-full border border-brdr bg-card px-3 py-2 text-xs font-semibold transition-colors hover:bg-surf2 ${
                        showQueue ? "border-sage text-sage" : "text-charcoal"
                      }`}
                    >
                      <ListMusic size={15} />
                      <span>Queue</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {error && (
          <div className="mb-6">
            <ErrorCard
              message={error}
              onRetry={() =>
                view.type === "search"
                  ? setSearchNonce((n) => n + 1)
                  : void loadHome()
              }
            />
          </div>
        )}

        {/* HOME */}
        {view.type === "home" && (
          <div className="min-h-[820px] space-y-9">
            {loading && (
              <div className="space-y-9" aria-label="Loading Sangeet feed">
                {[0, 1].map((row) => (
                  <div key={row} className="space-y-3">
                    <div className="h-5 w-40 animate-pulse rounded bg-cream" />
                    <div className="flex gap-3 overflow-hidden">
                      {[0, 1, 2, 3].map((card) => (
                        <div
                          key={card}
                          className="h-[232px] w-40 shrink-0 animate-pulse rounded-xl border border-brdr bg-card sm:h-[248px] sm:w-44"
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {!loading && shelves && shelves.length === 0 && (
              <EmptyCard message="YouTube Music returned nothing — try again in a moment." />
            )}

            {!loading &&
              shelves?.map((shelf) => (
                <ShelfRow
                  key={shelf.title + shelf.tracks[0]?.videoId}
                  title={shelf.title}
                >
                  {shelf.tracks.map((track) => (
                    <TrackCard
                      key={track.videoId}
                      track={track}
                      playing={
                        player.current?.videoId === track.videoId &&
                        player.isPlaying
                      }
                      onPlay={() =>
                        playShelf(shelf.tracks, shelf.tracks.indexOf(track))
                      }
                    />
                  ))}
                  {shelf.collections.map((item) => (
                    <CollectionCard
                      key={item.browseId ?? item.playlistId ?? item.title}
                      item={item}
                      onOpen={() => void openCollection(item)}
                    />
                  ))}
                </ShelfRow>
              ))}

            {player.liked.length > 0 && (
              <ShelfRow title="Liked">
                {player.liked.map((track) => (
                  <TrackCard
                    key={track.videoId}
                    track={track}
                    playing={
                      player.current?.videoId === track.videoId &&
                      player.isPlaying
                    }
                    onPlay={() =>
                      playShelf(player.liked, player.liked.indexOf(track))
                    }
                  />
                ))}
              </ShelfRow>
            )}
            {player.history.length > 0 && (
              <ShelfRow title="Recently played">
                {player.history.map((track) => (
                  <TrackCard
                    key={track.videoId}
                    track={track}
                    playing={
                      player.current?.videoId === track.videoId &&
                      player.isPlaying
                    }
                    onPlay={() =>
                      playShelf(player.history, player.history.indexOf(track))
                    }
                  />
                ))}
              </ShelfRow>
            )}
          </div>
        )}

        {/* SEARCH */}
        {view.type === "search" && (
          <div className="space-y-8">
            {!query.trim() && (
              <EmptyCard message="Type something above — Sangeet searches YouTube Music live." />
            )}
            {loading && query.trim() && <Spinner label="Searching…" />}
            {!loading && results && (
              <>
                {results.tracks.length > 0 && (
                  <section>
                    <h2 className="mb-3 text-sm font-bold uppercase tracking-[0.12em] text-charcoal">
                      Songs &amp; videos
                    </h2>
                    <div className="space-y-1">
                      {results.tracks.slice(0, 25).map((track, i) => (
                        <TrackRow
                          key={track.videoId}
                          track={track}
                          position={i + 1}
                          playing={player.current?.videoId === track.videoId}
                          onPlay={() => playShelf(results.tracks, i)}
                        />
                      ))}
                    </div>
                  </section>
                )}
                {results.albums.length > 0 && (
                  <ShelfRow title="Albums & singles">
                    {results.albums.map((item) => (
                      <CollectionCard
                        key={item.browseId ?? item.title}
                        item={item}
                        onOpen={() => void openCollection(item)}
                      />
                    ))}
                  </ShelfRow>
                )}
                {results.artists.length > 0 && (
                  <ShelfRow title="Artists">
                    {results.artists.map((item) => (
                      <CollectionCard
                        key={item.browseId ?? item.title}
                        item={item}
                        onOpen={() => void openCollection(item)}
                      />
                    ))}
                  </ShelfRow>
                )}
                {results.playlists.length > 0 && (
                  <ShelfRow title="Playlists">
                    {results.playlists.map((item) => (
                      <CollectionCard
                        key={item.browseId ?? item.title}
                        item={item}
                        onOpen={() => void openCollection(item)}
                      />
                    ))}
                  </ShelfRow>
                )}
                {!results.tracks.length &&
                  !results.albums.length &&
                  !results.artists.length &&
                  !results.playlists.length && (
                    <EmptyCard message="Nothing found — try different words." />
                  )}
              </>
            )}
          </div>
        )}

        {/* COLLECTION */}
        {view.type === "collection" && (
          <div className="space-y-6">
            {loading && !collection && <Spinner label="Opening…" />}
            {collection && (
              <>
                <div className="flex flex-wrap items-end gap-5">
                  {collection.thumbnail && (
                    <div className="aspect-square h-32 w-32 shrink-0 overflow-hidden rounded-2xl border border-brdr bg-cream shadow sm:h-40 sm:w-40">
                      <SafeImage
                        src={collection.thumbnail}
                        alt=""
                        className="h-full w-full object-cover"
                        fallback={
                          <div className="flex h-full w-full items-center justify-center text-sage">
                            <ListMusic size={34} aria-hidden />
                          </div>
                        }
                      />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-sage">
                      {collection.kind}
                    </p>
                    <h2 className="truncate text-2xl font-bold text-charcoal sm:text-3xl">
                      {collection.title}
                    </h2>
                    <p className="mt-1 truncate text-sm text-text-s">
                      {collection.subtitle || "YouTube Music"}
                      {collection.tracks.length
                        ? ` · ${collection.tracks.length} tracks`
                        : ""}
                    </p>
                    {collection.tracks.length > 0 && (
                      <button
                        onClick={() => playCollection(collection)}
                        disabled={!player.canControlPlayback}
                        className="btn-primary mt-4"
                      >
                        <Play size={15} className="mr-1.5" /> Play all
                      </button>
                    )}
                  </div>
                </div>
                {collection.tracks.length > 0 ? (
                  <div className="space-y-1">
                    {collection.tracks.map((track, i) => (
                      <TrackRow
                        key={track.videoId}
                        track={track}
                        position={i + 1}
                        playing={player.current?.videoId === track.videoId}
                        onPlay={() => playShelf(collection.tracks, i)}
                      />
                    ))}
                  </div>
                ) : (
                  <EmptyCard message="No playable tracks found in this collection." />
                )}
              </>
            )}
          </div>
        )}

        <aside
          aria-label="Audio source and Jam privacy note"
          className="mt-10 rounded-2xl border border-brdr bg-card p-4 text-xs leading-relaxed text-text-s"
        >
          <p>{COPY.sangeet.sourceNotice}</p>
          <p className="mt-1.5">{COPY.sangeet.jamPrivacyNotice}</p>
        </aside>
      </div>

      {/* FULL PLAYER BAR */}
      {hasPlayer && (
        <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-brdr bg-card">
          {player.lastError && (
            <p
              className="bg-[var(--err-bg)] px-4 py-1 text-center text-[11px] font-semibold"
              style={{ color: "var(--err-text)" }}
            >
              {player.lastError}
            </p>
          )}

          {showQueue && (
            <div className="mx-auto max-h-64 max-w-content overflow-y-auto border-b border-brdr px-6 py-3 md:px-12">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-text-s">
                  Up next ({player.queue.length})
                </p>
                {player.canControlPlayback && (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => void loadRadio()}
                      className="rounded-full border border-brdr px-3 py-1 text-[11px] font-semibold text-charcoal hover:bg-surf2"
                    >
                      Start radio
                    </button>
                    {player.queue.length > 1 && (
                      <button
                        onClick={player.clearQueue}
                        className="inline-flex items-center gap-1 rounded-full border border-brdr px-3 py-1 text-[11px] font-semibold text-text-s hover:bg-surf2 hover:text-charcoal"
                      >
                        <Trash2 size={12} /> Clear
                      </button>
                    )}
                  </div>
                )}
              </div>
              {player.queue.map((track, i) => (
                <TrackRow
                  key={track.videoId + i}
                  track={track}
                  position={i + 1}
                  playing={
                    player.queue[player.index]?.videoId === track.videoId &&
                    player.index === i
                  }
                  onPlay={() => player.playTrack(track, player.queue)}
                  onRemove={
                    player.canControlPlayback && player.queue.length > 1
                      ? () => player.removeFromQueue(i)
                      : undefined
                  }
                />
              ))}
            </div>
          )}

          <div className="mx-auto flex max-w-content items-center gap-2 px-6 pt-2 md:px-12">
            <span className="w-8 shrink-0 text-right text-[10px] tabular-nums text-text-s">
              {fmt(player.position)}
            </span>
            <div className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-surf2">
              <input
                type="range"
                min={0}
                max={Math.floor(player.duration) || 0}
                value={Math.floor(player.position)}
                disabled={!player.canControlPlayback}
                onChange={(e) => player.seek(Number(e.target.value))}
                aria-label="Seek"
                className="absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
              />
              <div
                className="h-full rounded-full bg-sage transition-[width] duration-150"
                style={{ width: `${pct}%` }}
              />
            </div>
            <span className="w-8 shrink-0 text-[10px] tabular-nums text-text-s">
              {fmt(player.duration)}
            </span>
          </div>

          <div className="mx-auto grid max-w-content grid-cols-12 items-center gap-3 px-6 py-2.5 md:px-12">
            <div className="col-span-6 flex min-w-0 items-center gap-3 sm:col-span-5 lg:col-span-4">
              <div className="aspect-square h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-cream">
                <SafeImage
                  src={player.current?.thumbnail}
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
                <p className="truncate text-sm font-bold text-charcoal">
                  {player.current?.title}
                </p>
                <p className="truncate text-xs text-text-s">
                  {player.current?.artist}
                </p>
              </div>
            </div>

            <div className="col-span-6 flex items-center justify-end gap-0.5 sm:col-span-4 sm:justify-center lg:col-span-4">
              <button
                onClick={() => player.setShuffle(!player.shuffle)}
                disabled={!player.canControlPlayback}
                aria-label="Shuffle"
                className={`hidden rounded-full p-2 transition-colors hover:bg-surf2 disabled:cursor-not-allowed disabled:opacity-35 sm:inline-flex ${
                  player.shuffle ? "text-sage" : "text-charcoal"
                }`}
              >
                <Shuffle size={15} />
              </button>
              <button
                onClick={player.prev}
                disabled={!player.canControlPlayback}
                aria-label="Previous"
                className="rounded-full p-2 text-charcoal hover:bg-surf2 disabled:cursor-not-allowed disabled:opacity-35"
              >
                <SkipBack size={18} />
              </button>
              <button
                onClick={player.toggle}
                disabled={!player.canControlPlayback}
                aria-label={player.isPlaying ? "Pause" : "Play"}
                className="mx-1 rounded-full bg-sage p-2.5 text-white transition-colors hover:bg-sage-dk disabled:cursor-not-allowed disabled:opacity-45"
              >
                {player.isPlaying ? (
                  <Pause size={18} />
                ) : (
                  <Play size={18} className="ml-0.5" />
                )}
              </button>
              <button
                onClick={player.next}
                disabled={!player.canControlPlayback}
                aria-label="Next"
                className="rounded-full p-2 text-charcoal hover:bg-surf2 disabled:cursor-not-allowed disabled:opacity-35"
              >
                <SkipForward size={18} />
              </button>
              <button
                onClick={player.cycleRepeat}
                disabled={!player.canControlPlayback}
                aria-label={`Repeat: ${player.repeat}`}
                className={`hidden rounded-full p-2 transition-colors hover:bg-surf2 disabled:cursor-not-allowed disabled:opacity-35 sm:inline-flex ${
                  player.repeat !== "off" ? "text-sage" : "text-charcoal"
                }`}
              >
                {player.repeat === "one" ? (
                  <Repeat1 size={15} />
                ) : (
                  <Repeat size={15} />
                )}
              </button>
            </div>

            <div className="hidden items-center justify-end gap-1.5 sm:col-span-3 sm:flex lg:col-span-4">
              <div className="hidden items-center gap-1.5 lg:flex">
                <button
                  onClick={player.toggleMute}
                  aria-label={
                    player.muted || player.volume === 0 ? "Unmute" : "Mute"
                  }
                  className="rounded-full p-1.5 text-charcoal hover:bg-surf2"
                >
                  <VolumeButtonIcon
                    muted={player.muted}
                    volume={player.volume}
                  />
                </button>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={player.muted ? 0 : player.volume}
                  onChange={(e) => player.setVolume(Number(e.target.value))}
                  aria-label="Volume"
                  className="h-1.5 w-20 cursor-pointer accent-[var(--sage)]"
                />
              </div>
              {player.current && (
                <button
                  onClick={() => player.toggleLike(player.current!)}
                  aria-label="Like"
                  className={`rounded-full p-2 hover:bg-surf2 ${
                    player.isLiked(player.current.videoId)
                      ? "text-saffron"
                      : "text-charcoal"
                  }`}
                >
                  <Heart
                    size={16}
                    fill={
                      player.isLiked(player.current.videoId)
                        ? "currentColor"
                        : "none"
                    }
                  />
                </button>
              )}
              <button
                onClick={() => setShowQueue((v) => !v)}
                aria-label="Queue"
                className={`rounded-full p-2 hover:bg-surf2 ${
                  showQueue ? "text-sage" : "text-charcoal"
                }`}
              >
                <ListMusic size={16} />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
