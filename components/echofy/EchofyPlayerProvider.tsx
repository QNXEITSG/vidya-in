"use client";

/**
 * ECHOFY player — the single source of truth for playback across the whole
 * VIDYA site. A hidden YouTube IFrame player is mounted once inside the root
 * layout, so music keeps playing through every client-side navigation.
 * The floating mini-player (EchofyMiniPlayer) and the full /echofy UI both
 * read from this context.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { EchofyTrack } from "@/lib/echofy/types";

/* ── minimal YouTube IFrame API typings ─────────────────────────── */

type YTPlayer = {
  loadVideoById: (videoId: string) => void;
  playVideo: () => void;
  pauseVideo: () => void;
  stopVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  getPlayerState: () => number;
  setVolume: (volume: number) => void;
  destroy: () => void;
};

type YTNamespace = {
  Player: new (
    el: HTMLElement | string,
    config: {
      height?: string;
      width?: string;
      videoId?: string;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: () => void;
        onStateChange?: (event: { data: number }) => void;
        onError?: (event: { data: number }) => void;
      };
    },
  ) => YTPlayer;
};

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

const YT_STATE = {
  ENDED: 0,
  PLAYING: 1,
  PAUSED: 2,
} as const;

/* ── persistence ────────────────────────────────────────────────── */

const LIKED_KEY = "echofy-liked-v1";
const HISTORY_KEY = "echofy-history-v1";

function loadJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function saveJson(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage full or blocked — playback still works */
  }
}

/* ── context shape ──────────────────────────────────────────────── */

export type RepeatMode = "off" | "all" | "one";

type EchofyPlayerContext = {
  current: EchofyTrack | null;
  queue: EchofyTrack[];
  index: number;
  isPlaying: boolean;
  position: number;
  duration: number;
  shuffle: boolean;
  repeat: RepeatMode;
  liked: EchofyTrack[];
  history: EchofyTrack[];
  lastError: string | null;
  /** Play a track. With a queue, plays within it; without, fetches an autoplay radio. */
  playTrack: (track: EchofyTrack, queue?: EchofyTrack[]) => void;
  toggle: () => void;
  next: () => void;
  prev: () => void;
  seek: (seconds: number) => void;
  setShuffle: (on: boolean) => void;
  cycleRepeat: () => void;
  toggleLike: (track: EchofyTrack) => void;
  isLiked: (videoId: string) => boolean;
  close: () => void;
};

const PlayerContext = createContext<EchofyPlayerContext | null>(null);

export function useEchofyPlayer(): EchofyPlayerContext {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error("useEchofyPlayer must be used inside EchofyPlayerProvider");
  return ctx;
}

/* ── provider ───────────────────────────────────────────────────── */

export default function EchofyPlayerProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const playerRef = useRef<YTPlayer | null>(null);
  const [ready, setReady] = useState(false);

  const [current, setCurrent] = useState<EchofyTrack | null>(null);
  const [queue, setQueue] = useState<EchofyTrack[]>([]);
  const [index, setIndex] = useState(-1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  const [shuffle, setShuffleState] = useState(false);
  const [repeat, setRepeat] = useState<RepeatMode>("off");
  const [liked, setLiked] = useState<EchofyTrack[]>([]);
  const [history, setHistory] = useState<EchofyTrack[]>([]);
  const [lastError, setLastError] = useState<string | null>(null);

  // refs mirrored for use inside stable callbacks
  const stateRef = useRef({ queue, index, shuffle, repeat, current });
  useEffect(() => {
    stateRef.current = { queue, index, shuffle, repeat, current };
  }, [queue, index, shuffle, repeat, current]);

  // clicks that land before the YouTube IFrame API is ready must not be
  // swallowed — hold the last requested play and flush it on onReady
  const pendingPlayRef = useRef<{ track: EchofyTrack; queue?: EchofyTrack[] } | null>(null);
  const playTrackRef = useRef<(track: EchofyTrack, queue?: EchofyTrack[]) => void>(() => {});

  useEffect(() => {
    setLiked(loadJson<EchofyTrack[]>(LIKED_KEY, []));
    setHistory(loadJson<EchofyTrack[]>(HISTORY_KEY, []));
  }, []);

  const toggleLike = useCallback((track: EchofyTrack) => {
    setLiked((prev) => {
      const exists = prev.some((t) => t.videoId === track.videoId);
      const next = exists
        ? prev.filter((t) => t.videoId !== track.videoId)
        : [track, ...prev].slice(0, 500);
      saveJson(LIKED_KEY, next);
      return next;
    });
  }, []);

  const isLiked = useCallback(
    (videoId: string) => liked.some((t) => t.videoId === videoId),
    [liked],
  );

  const pushHistory = useCallback((track: EchofyTrack) => {
    setHistory((prev) => {
      const next = [track, ...prev.filter((t) => t.videoId !== track.videoId)].slice(0, 50);
      saveJson(HISTORY_KEY, next);
      return next;
    });
  }, []);

  /* ── queue navigation ─────────────────────────────────────────── */

  const advance = useCallback(
    (direction: 1 | -1, auto = false) => {
      const { queue: q, index: i, shuffle: sh, repeat: rp } = stateRef.current;
      if (!q.length) return;
      let nextIndex: number;
      if (sh && direction === 1) {
        do {
          nextIndex = Math.floor(Math.random() * q.length);
        } while (q.length > 1 && nextIndex === i);
      } else {
        nextIndex = i + direction;
      }
      if (nextIndex >= q.length) {
        if (rp === "all") nextIndex = 0;
        else if (auto) {
          setIsPlaying(false);
          return;
        } else nextIndex = q.length - 1;
      }
      if (nextIndex < 0) nextIndex = 0;
      setIndex(nextIndex);
      const track = q[nextIndex];
      if (track) {
        setCurrent(track);
        pushHistory(track);
        setLastError(null);
        playerRef.current?.loadVideoById(track.videoId);
      }
    },
    [pushHistory],
  );

  const next = useCallback(() => advance(1), [advance]);
  const prev = useCallback(() => {
    // standard player behaviour: restart the song first if we're past 3s
    const player = playerRef.current;
    if (player && player.getCurrentTime() > 3) {
      player.seekTo(0, true);
      return;
    }
    advance(-1);
  }, [advance]);

  /* ── YouTube IFrame bootstrap ─────────────────────────────────── */

  useEffect(() => {
    const onState = (event: { data: number }) => {
      if (event.data === YT_STATE.PLAYING) {
        setIsPlaying(true);
        setDuration(playerRef.current?.getDuration() ?? 0);
      } else if (event.data === YT_STATE.PAUSED) {
        setIsPlaying(false);
      } else if (event.data === YT_STATE.ENDED) {
        const { repeat: rp } = stateRef.current;
        if (rp === "one") {
          playerRef.current?.seekTo(0, true);
          playerRef.current?.playVideo();
        } else {
          advance(1, true);
        }
      }
    };
    const onError = (event: { data: number }) => {
      // 101 / 150: the uploader disabled embedding — skip forward
      if (event.data === 101 || event.data === 150) {
        setLastError("This track can't be played in the browser — skipping.");
        advance(1, true);
      } else if (event.data === 2 || event.data === 5 || event.data === 100) {
        setLastError("This track is unavailable — skipping.");
        advance(1, true);
      }
    };

    const createPlayer = () => {
      if (!window.YT || playerRef.current) return;
      playerRef.current = new window.YT.Player("echofy-yt-player", {
        height: "1",
        width: "1",
        playerVars: { playsinline: 1, autoplay: 0 },
        events: {
          onReady: () => {
            setReady(true);
            const pending = pendingPlayRef.current;
            if (pending) {
              pendingPlayRef.current = null;
              window.setTimeout(() => playTrackRef.current?.(pending.track, pending.queue), 0);
            }
          },
          onStateChange: onState,
          onError: onError,
        },
      });
    };

    if (window.YT?.Player) {
      createPlayer();
    } else {
      const existing = document.getElementById("echofy-yt-iframe-api");
      window.onYouTubeIframeAPIReady = createPlayer;
      if (!existing) {
        const tag = document.createElement("script");
        tag.id = "echofy-yt-iframe-api";
        tag.src = "https://www.youtube.com/iframe_api";
        document.head.appendChild(tag);
      }
    }

    // position ticker
    const timer = window.setInterval(() => {
      const player = playerRef.current;
      if (player && player.getPlayerState() === YT_STATE.PLAYING) {
        setPosition(player.getCurrentTime());
        const d = player.getDuration();
        if (d > 0) setDuration(d);
      }
    }, 500);

    return () => window.clearInterval(timer);
  }, [advance]);

  /* ── actions ──────────────────────────────────────────────────── */

  const playTrack = useCallback(
    (track: EchofyTrack, withQueue?: EchofyTrack[]) => {
      if (!ready) {
        pendingPlayRef.current = { track, queue: withQueue };
        return;
      }
      setLastError(null);
      pushHistory(track);
      if (withQueue && withQueue.length) {
        const i = Math.max(
          0,
          withQueue.findIndex((t) => t.videoId === track.videoId),
        );
        setQueue(withQueue);
        setIndex(i);
      } else {
        setQueue([track]);
        setIndex(0);
      }
      setCurrent(track);
      playerRef.current?.loadVideoById(track.videoId);

      // no queue given → build an autoplay radio so playback never dead-ends
      if (!withQueue || !withQueue.length) {
        void (async () => {
          try {
            const res = await fetch("/api/echofy/browse", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ videoId: track.videoId }),
            });
            if (!res.ok) return;
            const data = (await res.json()) as { queue?: EchofyTrack[] };
            const radio = (data.queue ?? []).filter((t) => t.videoId !== track.videoId);
            if (radio.length) {
              setQueue((prev) => {
                // only extend if the user hasn't started a different queue meanwhile
                if (stateRef.current.queue.length === 1 && stateRef.current.queue[0]?.videoId === track.videoId) {
                  setIndex(0);
                  return [track, ...radio];
                }
                return prev;
              });
            }
          } catch {
            /* radio is best-effort; the single track still plays */
          }
        })();
      }
    },
    [ready, pushHistory],
  );

  // keep the onReady flush pointing at the latest playTrack
  useEffect(() => {
    playTrackRef.current = playTrack;
  }, [playTrack]);

  const toggle = useCallback(() => {
    const player = playerRef.current;
    if (!player || !current) return;
    if (isPlaying) player.pauseVideo();
    else player.playVideo();
  }, [current, isPlaying]);

  const seek = useCallback((seconds: number) => {
    playerRef.current?.seekTo(seconds, true);
    setPosition(seconds);
  }, []);

  const setShuffle = useCallback((on: boolean) => setShuffleState(on), []);

  const cycleRepeat = useCallback(() => {
    setRepeat((prev) => (prev === "off" ? "all" : prev === "all" ? "one" : "off"));
  }, []);

  const close = useCallback(() => {
    playerRef.current?.stopVideo();
    setCurrent(null);
    setQueue([]);
    setIndex(-1);
    setIsPlaying(false);
    setPosition(0);
    setDuration(0);
  }, []);

  const value = useMemo<EchofyPlayerContext>(
    () => ({
      current,
      queue,
      index,
      isPlaying,
      position,
      duration,
      shuffle,
      repeat,
      liked,
      history,
      lastError,
      playTrack,
      toggle,
      next,
      prev,
      seek,
      setShuffle,
      cycleRepeat,
      toggleLike,
      isLiked,
      close,
    }),
    [
      current, queue, index, isPlaying, position, duration, shuffle, repeat,
      liked, history, lastError, playTrack, toggle, next, prev, seek,
      setShuffle, cycleRepeat, toggleLike, isLiked, close,
    ],
  );

  return (
    <PlayerContext.Provider value={value}>
      {children}
      {/* hidden YouTube player — survives every client-side navigation */}
      <div
        aria-hidden="true"
        style={{
          position: "fixed",
          bottom: 0,
          left: 0,
          width: 1,
          height: 1,
          opacity: 0.01,
          overflow: "hidden",
          pointerEvents: "none",
          zIndex: -1,
        }}
      >
        <div id="echofy-yt-player" />
      </div>
    </PlayerContext.Provider>
  );
}
