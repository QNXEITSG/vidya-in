"use client";

/**
 * ECHOFY player — the single source of truth for playback across the whole
 * VIDYA site, including real-time "Start a Jam" rooms (6-digit code, max 4
 * participants, host-only playback control, and live timestamp matching).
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
import { usePathname } from "next/navigation";
import type { EchofyTrack } from "@/lib/echofy/types";
import { trackEvent } from "@/lib/observability/analytics";
import {
  computeJamPosition,
  type JamCreateResponse,
  type JamJoinResponse,
  type JamPublicState,
} from "@/lib/echofy/jam-types";

type YTLoadArg = string | { videoId: string; startSeconds?: number };

type YTPlayer = {
  loadVideoById?: (arg: YTLoadArg) => void;
  cueVideoById?: (arg: YTLoadArg) => void;
  playVideo?: () => void;
  pauseVideo?: () => void;
  stopVideo?: () => void;
  seekTo?: (seconds: number, allowSeekAhead: boolean) => void;
  getCurrentTime?: () => number;
  getDuration?: () => number;
  getPlayerState?: () => number;
  setVolume?: (volume: number) => void;
  mute?: () => void;
  unMute?: () => void;
  destroy?: () => void;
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

const LIKED_KEY = "echofy-liked-v1";
const HISTORY_KEY = "echofy-history-v1";
const VOLUME_KEY = "echofy-volume-v1";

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

export type RepeatMode = "off" | "all" | "one";
export type JamRole = "host" | "listener" | null;
export type JamConnectionState = "idle" | "connected" | "reconnecting" | "offline";

type EchofyPlayerContext = {
  current: EchofyTrack | null;
  queue: EchofyTrack[];
  index: number;
  isPlaying: boolean;
  position: number;
  duration: number;
  volume: number;
  muted: boolean;
  shuffle: boolean;
  repeat: RepeatMode;
  liked: EchofyTrack[];
  history: EchofyTrack[];
  lastError: string | null;
  // Jam state
  jam: JamPublicState | null;
  jamRole: JamRole;
  jamMemberId: string | null;
  jamError: string | null;
  jamBusy: boolean;
  jamNeedsTapSync: boolean;
  jamConnectionState: JamConnectionState;
  jamSyncing: boolean;
  canControlPlayback: boolean;
  // Playback actions
  playTrack: (track: EchofyTrack, queue?: EchofyTrack[]) => void;
  toggle: () => void;
  next: () => void;
  prev: () => void;
  seek: (seconds: number) => void;
  seekBy: (deltaSeconds: number) => void;
  setVolume: (vol: number) => void;
  toggleMute: () => void;
  setShuffle: (on: boolean) => void;
  cycleRepeat: () => void;
  toggleLike: (track: EchofyTrack) => void;
  isLiked: (videoId: string) => boolean;
  removeFromQueue: (queueIdx: number) => void;
  clearQueue: () => void;
  close: () => void;
  // Jam actions
  startJam: (hostName?: string) => Promise<string | null>;
  joinJam: (code: string, name?: string) => Promise<boolean>;
  leaveJam: () => Promise<void>;
  resyncJamAudio: () => void;
  clearJamError: () => void;
};

const PlayerContext = createContext<EchofyPlayerContext | null>(null);

export function useEchofyPlayer(): EchofyPlayerContext {
  const ctx = useContext(PlayerContext);
  if (!ctx)
    throw new Error("useEchofyPlayer must be used inside EchofyPlayerProvider");
  return ctx;
}

export default function EchofyPlayerProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const playerRef = useRef<YTPlayer | null>(null);
  const readyRef = useRef(false);
  const [ready, setReady] = useState(false);
  const [playerRequested, setPlayerRequested] = useState(false);

  const [current, setCurrent] = useState<EchofyTrack | null>(null);
  const [queue, setQueue] = useState<EchofyTrack[]>([]);
  const [index, setIndex] = useState(-1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(85);
  const [muted, setMuted] = useState(false);
  const [shuffle, setShuffleState] = useState(false);
  const [repeat, setRepeat] = useState<RepeatMode>("off");
  const [liked, setLiked] = useState<EchofyTrack[]>([]);
  const [history, setHistory] = useState<EchofyTrack[]>([]);
  const [lastError, setLastError] = useState<string | null>(null);

  // Jam state
  const [jam, setJam] = useState<JamPublicState | null>(null);
  const [jamRole, setJamRole] = useState<JamRole>(null);
  const [jamMemberId, setJamMemberId] = useState<string | null>(null);
  const [jamError, setJamError] = useState<string | null>(null);
  const [jamBusy, setJamBusy] = useState(false);
  const [jamNeedsTapSync, setJamNeedsTapSync] = useState(false);
  const [jamConnectionState, setJamConnectionState] =
    useState<JamConnectionState>("idle");
  const [jamSyncing, setJamSyncing] = useState(false);
  const hostTokenRef = useRef<string | null>(null);
  const lastJamSnapshotRef = useRef<{
    jam: JamPublicState;
    receivedAt: number;
  } | null>(null);
  const pendingListenerSyncRef = useRef<{
    jam: JamPublicState;
    receivedAt: number;
  } | null>(null);

  const stateRef = useRef({
    queue,
    index,
    shuffle,
    repeat,
    current,
    isPlaying,
    position,
    duration,
    volume,
    muted,
    jam,
    jamRole,
    jamMemberId,
  });
  useEffect(() => {
    stateRef.current = {
      queue,
      index,
      shuffle,
      repeat,
      current,
      isPlaying,
      position,
      duration,
      volume,
      muted,
      jam,
      jamRole,
      jamMemberId,
    };
  }, [
    queue,
    index,
    shuffle,
    repeat,
    current,
    isPlaying,
    position,
    duration,
    volume,
    muted,
    jam,
    jamRole,
    jamMemberId,
  ]);

  const pendingPlayRef = useRef<{
    track: EchofyTrack;
    queue?: EchofyTrack[];
  } | null>(null);
  const playTrackRef = useRef<
    (track: EchofyTrack, queue?: EchofyTrack[]) => void
  >(() => {});

  useEffect(() => {
    setLiked(loadJson<EchofyTrack[]>(LIKED_KEY, []));
    setHistory(loadJson<EchofyTrack[]>(HISTORY_KEY, []));
    const savedVol = loadJson<number>(VOLUME_KEY, 85);
    if (typeof savedVol === "number" && Number.isFinite(savedVol)) {
      setVolumeState(Math.max(0, Math.min(100, Math.round(savedVol))));
    }
  }, []);

  // Lazy-load the YouTube IFrame API only when Sangeet is visited or playback/Jam starts.
  useEffect(() => {
    if (
      pathname.startsWith("/sangeet") ||
      pathname.startsWith("/echofy") ||
      Boolean(current) ||
      Boolean(jam)
    ) {
      setPlayerRequested(true);
    }
  }, [pathname, current, jam]);

  // Preload ONLY the next track thumbnail image.
  useEffect(() => {
    if (typeof window === "undefined" || index < 0 || index + 1 >= queue.length) {
      return;
    }
    const nextTrack = queue[index + 1];
    if (nextTrack?.thumbnail) {
      const img = new window.Image();
      img.decoding = "async";
      img.src = nextTrack.thumbnail;
    }
  }, [index, queue]);

  const canControlPlayback = jamRole !== "listener";

  const pushHostJamSync = useCallback(
    async (overrides?: {
      track?: EchofyTrack | null;
      queue?: EchofyTrack[];
      index?: number;
      isPlaying?: boolean;
      position?: number;
    }) => {
      const st = stateRef.current;
      if (st.jamRole !== "host" || !st.jam || !hostTokenRef.current) return;
      const track = overrides && "track" in overrides ? overrides.track ?? null : st.current;
      const nextQueue = overrides?.queue ?? st.queue;
      const nextIndex = overrides?.index ?? st.index;
      const nextPlay = overrides?.isPlaying ?? st.isPlaying;
      const player = playerRef.current;
      const livePos =
        readyRef.current && typeof player?.getCurrentTime === "function"
          ? player.getCurrentTime()
          : st.position;
      const nextPos = overrides?.position ?? livePos;

      try {
        const res = await fetch(`/api/echofy/jam/${st.jam.code}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "sync",
            hostToken: hostTokenRef.current,
            track,
            queue: nextQueue,
            index: nextIndex,
            isPlaying: nextPlay,
            position: nextPos,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as { jam?: JamPublicState };
          if (data.jam) setJam(data.jam);
        }
      } catch {
        // best-effort sync
      }
    },
    [],
  );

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
      const next = [
        track,
        ...prev.filter((t) => t.videoId !== track.videoId),
      ].slice(0, 50);
      saveJson(HISTORY_KEY, next);
      return next;
    });
  }, []);

  const applyListenerSnapshot = useCallback(
    (snapshot: JamPublicState, receivedAt: number) => {
      lastJamSnapshotRef.current = { jam: snapshot, receivedAt };
      setJam(snapshot);

      if (snapshot.ended) {
        setJamRole(null);
        setJamMemberId(null);
        hostTokenRef.current = null;
        setJamNeedsTapSync(false);
        setJamError("The host ended the Jam.");
        if (readyRef.current) {
          playerRef.current?.pauseVideo?.();
        }
        setIsPlaying(false);
        return;
      }

      setQueue(snapshot.queue);
      setIndex(snapshot.index);
      setCurrent(snapshot.track);

      const expectedPos = computeJamPosition(snapshot, receivedAt);
      setPosition(expectedPos);

      if (!readyRef.current || !playerRef.current) {
        pendingListenerSyncRef.current = { jam: snapshot, receivedAt };
        return;
      }

      const player = playerRef.current;
      const prevTrackId = stateRef.current.current?.videoId;
      const nextTrack = snapshot.track;

      if (!nextTrack) {
        player.stopVideo?.();
        setIsPlaying(false);
        setJamNeedsTapSync(false);
        return;
      }

      if (nextTrack.videoId !== prevTrackId) {
        pushHistory(nextTrack);
        if (snapshot.isPlaying) {
          player.loadVideoById?.({
            videoId: nextTrack.videoId,
            startSeconds: Math.floor(expectedPos),
          });
        } else {
          player.cueVideoById?.({
            videoId: nextTrack.videoId,
            startSeconds: Math.floor(expectedPos),
          });
          setIsPlaying(false);
        }
        return;
      }

      // Same track: sync play/pause and timestamp drift
      const localPos =
        typeof player.getCurrentTime === "function"
          ? player.getCurrentTime()
          : stateRef.current.position;
      if (Math.abs(localPos - expectedPos) > 2.0) {
        player.seekTo?.(expectedPos, true);
        setPosition(expectedPos);
      }

      const ytState =
        typeof player.getPlayerState === "function"
          ? player.getPlayerState()
          : -1;
      if (snapshot.isPlaying && ytState !== YT_STATE.PLAYING) {
        player.playVideo?.();
      } else if (!snapshot.isPlaying && ytState === YT_STATE.PLAYING) {
        player.pauseVideo?.();
        setIsPlaying(false);
      }

      if (!snapshot.isPlaying) {
        setJamNeedsTapSync(false);
      }
    },
    [pushHistory],
  );

  const advance = useCallback(
    (direction: 1 | -1, auto = false) => {
      if (stateRef.current.jamRole === "listener") return;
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
          void pushHostJamSync({ isPlaying: false });
          return;
        } else nextIndex = q.length - 1;
      }
      if (nextIndex < 0) nextIndex = 0;
      setIndex(nextIndex);
      const track = q[nextIndex];
      if (track) {
        setCurrent(track);
        setPosition(0);
        pushHistory(track);
        setLastError(null);
        if (readyRef.current) {
          playerRef.current?.loadVideoById?.(track.videoId);
        }
        void pushHostJamSync({
          track,
          queue: q,
          index: nextIndex,
          isPlaying: true,
          position: 0,
        });
      }
    },
    [pushHistory, pushHostJamSync],
  );

  const next = useCallback(() => {
    if (stateRef.current.jamRole === "listener") return;
    advance(1);
  }, [advance]);

  const prev = useCallback(() => {
    if (stateRef.current.jamRole === "listener") return;
    const player = playerRef.current;
    const curTime =
      readyRef.current && typeof player?.getCurrentTime === "function"
        ? player.getCurrentTime()
        : stateRef.current.position;
    if (curTime > 3 && typeof player?.seekTo === "function") {
      player.seekTo(0, true);
      setPosition(0);
      void pushHostJamSync({ position: 0 });
      return;
    }
    advance(-1);
  }, [advance, pushHostJamSync]);

  useEffect(() => {
    const onState = (event: { data: number }) => {
      const player = playerRef.current;
      if (event.data === YT_STATE.PLAYING) {
        setIsPlaying(true);
        setJamNeedsTapSync(false);
        const d =
          typeof player?.getDuration === "function"
            ? player.getDuration() || 0
            : 0;
        if (d > 0) setDuration(d);
        if (stateRef.current.jamRole === "host") {
          const cur =
            typeof player?.getCurrentTime === "function"
              ? player.getCurrentTime()
              : stateRef.current.position;
          void pushHostJamSync({ isPlaying: true, position: cur });
        }
      } else if (event.data === YT_STATE.PAUSED) {
        setIsPlaying(false);
        if (stateRef.current.jamRole === "host") {
          const cur =
            typeof player?.getCurrentTime === "function"
              ? player.getCurrentTime()
              : stateRef.current.position;
          void pushHostJamSync({ isPlaying: false, position: cur });
        }
      } else if (event.data === YT_STATE.ENDED) {
        if (stateRef.current.jamRole === "listener") return;
        const { repeat: rp } = stateRef.current;
        if (rp === "one") {
          player?.seekTo?.(0, true);
          player?.playVideo?.();
          void pushHostJamSync({ isPlaying: true, position: 0 });
        } else {
          advance(1, true);
        }
      }
    };

    const onError = (event: { data: number }) => {
      if (stateRef.current.jamRole === "listener") return;
      if (event.data === 101 || event.data === 150) {
        setLastError("This track can't be played in the browser — skipping.");
        advance(1, true);
      } else if (event.data === 2 || event.data === 5 || event.data === 100) {
        setLastError("This track is unavailable — skipping.");
        advance(1, true);
      }
    };

    const createPlayer = () => {
      if (!window.YT?.Player || playerRef.current) return;
      playerRef.current = new window.YT.Player("echofy-yt-player", {
        height: "1",
        width: "1",
        playerVars: { playsinline: 1, autoplay: 0 },
        events: {
          onReady: () => {
            readyRef.current = true;
            setReady(true);
            const p = playerRef.current;
            const { volume: vol, muted: isMuted } = stateRef.current;
            p?.setVolume?.(vol);
            if (isMuted) p?.mute?.();

            const pendingSync = pendingListenerSyncRef.current;
            if (pendingSync && stateRef.current.jamRole === "listener") {
              pendingListenerSyncRef.current = null;
              applyListenerSnapshot(pendingSync.jam, pendingSync.receivedAt);
              return;
            }

            const pending = pendingPlayRef.current;
            if (pending) {
              pendingPlayRef.current = null;
              window.setTimeout(
                () => playTrackRef.current?.(pending.track, pending.queue),
                0,
              );
            }
          },
          onStateChange: onState,
          onError,
        },
      });
    };

    if (!playerRequested) {
      return;
    }

    if (window.YT?.Player) {
      createPlayer();
    } else {
      const existing = document.getElementById("echofy-yt-iframe-api");
      window.onYouTubeIframeAPIReady = createPlayer;
      if (!existing) {
        const tag = document.createElement("script");
        tag.id = "echofy-yt-iframe-api";
        tag.src = "https://www.youtube.com/iframe_api";
        tag.async = true;
        tag.onerror = () => {
          setLastError(
            "The audio player script could not load. Check your network or content blocker and retry.",
          );
        };
        document.head.appendChild(tag);
      }
    }

    const timer = window.setInterval(() => {
      const player = playerRef.current;
      if (
        readyRef.current &&
        player &&
        typeof player.getPlayerState === "function" &&
        player.getPlayerState() === YT_STATE.PLAYING
      ) {
        if (typeof player.getCurrentTime === "function") {
          setPosition(player.getCurrentTime());
        }
        if (typeof player.getDuration === "function") {
          const d = player.getDuration();
          if (d > 0) setDuration(d);
        }
      }
    }, 500);

    return () => {
      window.clearInterval(timer);
    };
  }, [playerRequested, advance, applyListenerSnapshot, pushHostJamSync]);

  // Jam SSE subscription with reconnect backoff + heartbeats + listener timestamp drift guard
  useEffect(() => {
    if (!jam?.code || !jamRole || jam.ended) {
      setJamConnectionState("idle");
      setJamSyncing(false);
      return;
    }
    const code = jam.code;
    let closed = false;
    let es: EventSource | null = null;
    let reconnectTimer: number | null = null;
    let syncingTimer: number | null = null;
    let attempt = 0;

    const connectSse = () => {
      if (closed) return;
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        setJamConnectionState("offline");
        return;
      }
      es?.close();
      es = new EventSource(`/api/echofy/jam/${code}?stream=1`);
      es.onopen = () => {
        if (closed) return;
        attempt = 0;
        setJamConnectionState("connected");
      };
      es.addEventListener("state", (ev) => {
        if (closed) return;
        setJamConnectionState("connected");
        try {
          const snapshot = JSON.parse((ev as MessageEvent).data) as JamPublicState;
          const now = Date.now();
          if (stateRef.current.jamRole === "listener") {
            applyListenerSnapshot(snapshot, now);
          } else {
            setJam(snapshot);
          }
        } catch {
          // ignore malformed frame
        }
      });
      es.onerror = () => {
        if (closed) return;
        es?.close();
        es = null;
        if (typeof navigator !== "undefined" && !navigator.onLine) {
          setJamConnectionState("offline");
          return;
        }
        setJamConnectionState("reconnecting");
        const delay = Math.min(8000, 1000 * Math.pow(2, attempt));
        attempt += 1;
        if (reconnectTimer) window.clearTimeout(reconnectTimer);
        reconnectTimer = window.setTimeout(connectSse, delay);
      };
    };

    const handleOnline = () => {
      attempt = 0;
      connectSse();
    };
    const handleOffline = () => {
      setJamConnectionState("offline");
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    connectSse();

    // Heartbeat & timestamp sync loop
    const hbInterval = window.setInterval(async () => {
      const st = stateRef.current;
      if (closed || !st.jam || !st.jamMemberId) return;
      const player = playerRef.current;
      const livePos =
        readyRef.current && typeof player?.getCurrentTime === "function"
          ? player.getCurrentTime()
          : st.position;
      try {
        const res = await fetch(`/api/echofy/jam/${code}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "heartbeat",
            memberId: st.jamMemberId,
            ...(st.jamRole === "host" && hostTokenRef.current
              ? {
                  hostToken: hostTokenRef.current,
                  isPlaying: st.isPlaying,
                  position: livePos,
                }
              : {}),
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as { jam?: JamPublicState };
          if (data.jam && !closed) {
            if (st.jamRole === "listener") {
              applyListenerSnapshot(data.jam, Date.now());
            } else {
              setJam(data.jam);
            }
          }
        }
      } catch {
        // retry on next heartbeat
      }
    }, 3000);

    // Listener drift guard & autoplay prompt check
    const driftTimer = window.setInterval(() => {
      const st = stateRef.current;
      if (closed || st.jamRole !== "listener" || !lastJamSnapshotRef.current) {
        return;
      }
      const { jam: snap, receivedAt } = lastJamSnapshotRef.current;
      if (!snap.track || !snap.isPlaying || !readyRef.current || !playerRef.current) {
        return;
      }
      const player = playerRef.current;
      const ytState =
        typeof player.getPlayerState === "function"
          ? player.getPlayerState()
          : -1;
      if (ytState !== YT_STATE.PLAYING) {
        // Browser likely blocked unmuted autoplay without direct user tap
        if (Date.now() - receivedAt > 1500) {
          setJamNeedsTapSync(true);
        }
        return;
      }
      setJamNeedsTapSync(false);
      const expected = computeJamPosition(snap, receivedAt);
      const actual =
        typeof player.getCurrentTime === "function"
          ? player.getCurrentTime()
          : st.position;
      if (Math.abs(actual - expected) > 2.2) {
        setJamSyncing(true);
        player.seekTo?.(expected, true);
        setPosition(expected);
        if (syncingTimer) window.clearTimeout(syncingTimer);
        syncingTimer = window.setTimeout(() => setJamSyncing(false), 1200);
      }
    }, 1500);

    return () => {
      closed = true;
      es?.close();
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
      if (syncingTimer) window.clearTimeout(syncingTimer);
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      window.clearInterval(hbInterval);
      window.clearInterval(driftTimer);
    };
  }, [jam?.code, jam?.ended, jamRole, applyListenerSnapshot]);

  const playTrack = useCallback(
    (track: EchofyTrack, withQueue?: EchofyTrack[]) => {
      if (stateRef.current.jamRole === "listener") {
        setJamError("Only the Jam creator can change or play tracks.");
        return;
      }
      setPlayerRequested(true);
      if (!ready && !readyRef.current) {
        pendingPlayRef.current = { track, queue: withQueue };
        return;
      }
      setLastError(null);
      setPosition(0);
      pushHistory(track);
      let nextQueue: EchofyTrack[];
      let nextIdx: number;
      if (withQueue && withQueue.length) {
        nextIdx = Math.max(
          0,
          withQueue.findIndex((t) => t.videoId === track.videoId),
        );
        nextQueue = withQueue;
      } else {
        nextQueue = [track];
        nextIdx = 0;
      }
      setQueue(nextQueue);
      setIndex(nextIdx);
      setCurrent(track);
      playerRef.current?.loadVideoById?.(track.videoId);
      void pushHostJamSync({
        track,
        queue: nextQueue,
        index: nextIdx,
        isPlaying: true,
        position: 0,
      });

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
            const radio = (data.queue ?? []).filter(
              (t) => t.videoId !== track.videoId,
            );
            if (radio.length) {
              setQueue((prevQ) => {
                if (
                  stateRef.current.queue.length === 1 &&
                  stateRef.current.queue[0]?.videoId === track.videoId
                ) {
                  const fullQ = [track, ...radio];
                  setIndex(0);
                  void pushHostJamSync({ queue: fullQ, index: 0 });
                  return fullQ;
                }
                return prevQ;
              });
            }
          } catch {
            /* radio is best-effort */
          }
        })();
      }
    },
    [ready, pushHistory, pushHostJamSync],
  );

  useEffect(() => {
    playTrackRef.current = playTrack;
  }, [playTrack]);

  const toggle = useCallback(() => {
    if (stateRef.current.jamRole === "listener") {
      setJamError("Only the Jam creator can pause or resume playback.");
      return;
    }
    const player = playerRef.current;
    if (!player || !current || !readyRef.current) return;
    if (isPlaying) {
      player.pauseVideo?.();
      setIsPlaying(false);
      void pushHostJamSync({ isPlaying: false });
    } else {
      player.playVideo?.();
      setIsPlaying(true);
      void pushHostJamSync({ isPlaying: true });
    }
  }, [current, isPlaying, pushHostJamSync]);

  const seek = useCallback(
    (seconds: number) => {
      if (stateRef.current.jamRole === "listener") return;
      const clamped = Math.max(
        0,
        Math.min(stateRef.current.duration || seconds, seconds),
      );
      if (readyRef.current) {
        playerRef.current?.seekTo?.(clamped, true);
      }
      setPosition(clamped);
      void pushHostJamSync({ position: clamped });
    },
    [pushHostJamSync],
  );

  const seekBy = useCallback(
    (deltaSeconds: number) => {
      if (stateRef.current.jamRole === "listener") return;
      seek(stateRef.current.position + deltaSeconds);
    },
    [seek],
  );

  const setVolume = useCallback((vol: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(vol)));
    setVolumeState(clamped);
    saveJson(VOLUME_KEY, clamped);
    if (clamped > 0 && stateRef.current.muted) {
      setMuted(false);
      if (readyRef.current) playerRef.current?.unMute?.();
    } else if (clamped === 0) {
      setMuted(true);
    }
    if (readyRef.current) {
      playerRef.current?.setVolume?.(clamped);
    }
  }, []);

  const toggleMute = useCallback(() => {
    setMuted((prevMuted) => {
      const nextMuted = !prevMuted;
      if (readyRef.current) {
        if (nextMuted) {
          playerRef.current?.mute?.();
        } else {
          playerRef.current?.unMute?.();
          playerRef.current?.setVolume?.(
            stateRef.current.volume > 0 ? stateRef.current.volume : 70,
          );
        }
      }
      if (!nextMuted && stateRef.current.volume === 0) {
        setVolumeState(70);
        saveJson(VOLUME_KEY, 70);
      }
      return nextMuted;
    });
  }, []);

  const setShuffle = useCallback((on: boolean) => {
    if (stateRef.current.jamRole === "listener") return;
    setShuffleState(on);
  }, []);

  const cycleRepeat = useCallback(() => {
    if (stateRef.current.jamRole === "listener") return;
    setRepeat((prevR) =>
      prevR === "off" ? "all" : prevR === "all" ? "one" : "off",
    );
  }, []);

  const removeFromQueue = useCallback(
    (queueIdx: number) => {
      if (stateRef.current.jamRole === "listener") return;
      setQueue((prevQ) => {
        if (queueIdx < 0 || queueIdx >= prevQ.length || prevQ.length <= 1) {
          return prevQ;
        }
        const nextQ = prevQ.filter((_, i) => i !== queueIdx);
        let nextCurIdx = stateRef.current.index;
        let nextTrack = stateRef.current.current;
        if (queueIdx < nextCurIdx) {
          nextCurIdx -= 1;
        } else if (queueIdx === nextCurIdx) {
          nextCurIdx = Math.min(nextCurIdx, nextQ.length - 1);
          nextTrack = nextQ[nextCurIdx] ?? null;
          if (nextTrack) {
            setCurrent(nextTrack);
            if (readyRef.current) {
              playerRef.current?.loadVideoById?.(nextTrack.videoId);
            }
          }
        }
        setIndex(nextCurIdx);
        void pushHostJamSync({
          track: nextTrack,
          queue: nextQ,
          index: nextCurIdx,
        });
        return nextQ;
      });
    },
    [pushHostJamSync],
  );

  const clearQueue = useCallback(() => {
    if (stateRef.current.jamRole === "listener") return;
    const cur = stateRef.current.current;
    if (!cur) {
      setQueue([]);
      setIndex(-1);
      void pushHostJamSync({ track: null, queue: [], index: -1, isPlaying: false });
      return;
    }
    setQueue([cur]);
    setIndex(0);
    void pushHostJamSync({ queue: [cur], index: 0 });
  }, [pushHostJamSync]);

  const close = useCallback(() => {
    if (stateRef.current.jamRole === "listener") return;
    if (readyRef.current) {
      playerRef.current?.stopVideo?.();
      playerRef.current?.destroy?.();
      playerRef.current = null;
      readyRef.current = false;
      setReady(false);
      setPlayerRequested(false);
    }
    setCurrent(null);
    setQueue([]);
    setIndex(-1);
    setIsPlaying(false);
    setPosition(0);
    setDuration(0);
    void pushHostJamSync({
      track: null,
      queue: [],
      index: -1,
      isPlaying: false,
      position: 0,
    });
  }, [pushHostJamSync]);

  /* ── Media Session API (lock-screen & hardware controls) ───── */

  useEffect(() => {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator)) {
      return;
    }
    const ms = navigator.mediaSession;
    if (!current) {
      ms.metadata = null;
      ms.playbackState = "none";
      return;
    }
    if (typeof MediaMetadata !== "undefined") {
      ms.metadata = new MediaMetadata({
        title: current.title,
        artist: current.artist,
        album: "Sangeet · VIDYA",
        artwork: current.thumbnail
          ? [
              { src: current.thumbnail, sizes: "120x90", type: "image/jpeg" },
              { src: current.thumbnail, sizes: "480x360", type: "image/jpeg" },
            ]
          : [],
      });
    }
    ms.playbackState = isPlaying ? "playing" : "paused";
    try {
      ms.setActionHandler("play", () => {
        if (stateRef.current.jamRole !== "listener" && !stateRef.current.isPlaying) {
          playerRef.current?.playVideo?.();
        }
      });
      ms.setActionHandler("pause", () => {
        if (stateRef.current.jamRole !== "listener" && stateRef.current.isPlaying) {
          playerRef.current?.pauseVideo?.();
        }
      });
      ms.setActionHandler("previoustrack", () => prev());
      ms.setActionHandler("nexttrack", () => next());
    } catch {
      // ignore unsupported Media Session handlers
    }
  }, [current, isPlaying, next, prev]);

  /* ── Jam lifecycle actions ──────────────────────────────────── */

  const startJam = useCallback(async (hostName?: string): Promise<string | null> => {
    setPlayerRequested(true);
    setJamBusy(true);
    setJamError(null);
    try {
      const st = stateRef.current;
      const livePos =
        readyRef.current && typeof playerRef.current?.getCurrentTime === "function"
          ? playerRef.current.getCurrentTime()
          : st.position;
      const res = await fetch("/api/echofy/jam", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create",
          hostName: hostName?.trim() || "Host",
          track: st.current,
          queue: st.queue,
          index: st.index,
          isPlaying: st.isPlaying,
          position: livePos,
        }),
      });
      const data = (await res.json().catch(() => null)) as
        | (JamCreateResponse & { error?: string })
        | null;
      if (!res.ok || !data?.jam || !data.hostToken) {
        setJamError(data?.error ?? "Could not start Jam.");
        return null;
      }
      hostTokenRef.current = data.hostToken;
      setJam(data.jam);
      setJamRole("host");
      setJamMemberId(data.memberId);
      setJamNeedsTapSync(false);
      trackEvent("jam_created", "/sangeet", "sangeet");
      return data.jam.code;
    } catch {
      trackEvent("error_shown", "/sangeet", "sangeet");
      setJamError("Could not start Jam. Please try again.");
      return null;
    } finally {
      setJamBusy(false);
    }
  }, []);

  const joinJam = useCallback(
    async (code: string, name?: string): Promise<boolean> => {
      const cleanCode = code.replace(/\D/g, "").slice(0, 6);
      if (cleanCode.length !== 6) {
        setJamError("Please enter a 6-digit Jam code.");
        return false;
      }
      setPlayerRequested(true);
      setJamBusy(true);
      setJamError(null);
      try {
        const res = await fetch("/api/echofy/jam", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "join",
            code: cleanCode,
            name: name?.trim() || undefined,
          }),
        });
        const data = (await res.json().catch(() => null)) as
          | (JamJoinResponse & { error?: string })
          | null;
        if (!res.ok || !data?.jam || !data.memberId) {
          setJamError(data?.error ?? "Could not join Jam.");
          return false;
        }
        hostTokenRef.current = null;
        setJamRole("listener");
        setJamMemberId(data.memberId);
        applyListenerSnapshot(data.jam, Date.now());
        return true;
      } catch {
        setJamError("Could not join Jam. Please try again.");
        return false;
      } finally {
        setJamBusy(false);
      }
    },
    [applyListenerSnapshot],
  );

  const leaveJam = useCallback(async () => {
    const st = stateRef.current;
    const code = st.jam?.code;
    const memberId = st.jamMemberId;
    const hostToken = hostTokenRef.current;

    hostTokenRef.current = null;
    lastJamSnapshotRef.current = null;
    pendingListenerSyncRef.current = null;
    setJam(null);
    setJamRole(null);
    setJamMemberId(null);
    setJamNeedsTapSync(false);
    setJamError(null);

    if (st.jamRole === "listener" && readyRef.current) {
      playerRef.current?.pauseVideo?.();
      setIsPlaying(false);
    }

    if (code) {
      try {
        await fetch(`/api/echofy/jam/${code}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: st.jamRole === "host" ? "end" : "leave",
            memberId: memberId ?? undefined,
            hostToken: hostToken ?? undefined,
          }),
        });
      } catch {
        // best-effort leave
      }
    }
  }, []);

  const resyncJamAudio = useCallback(() => {
    const snapEntry = lastJamSnapshotRef.current;
    const player = playerRef.current;
    if (!snapEntry || !snapEntry.jam.track || !readyRef.current || !player) {
      return;
    }
    const target = computeJamPosition(snapEntry.jam, snapEntry.receivedAt);
    player.loadVideoById?.({
      videoId: snapEntry.jam.track.videoId,
      startSeconds: Math.floor(target),
    });
    player.playVideo?.();
    setPosition(target);
    setJamNeedsTapSync(false);
  }, []);

  const clearJamError = useCallback(() => setJamError(null), []);

  const value = useMemo<EchofyPlayerContext>(
    () => ({
      current,
      queue,
      index,
      isPlaying,
      position,
      duration,
      volume,
      muted,
      shuffle,
      repeat,
      liked,
      history,
      lastError,
      jam,
      jamRole,
      jamMemberId,
      jamError,
      jamBusy,
      jamNeedsTapSync,
      jamConnectionState,
      jamSyncing,
      canControlPlayback,
      playTrack,
      toggle,
      next,
      prev,
      seek,
      seekBy,
      setVolume,
      toggleMute,
      setShuffle,
      cycleRepeat,
      toggleLike,
      isLiked,
      removeFromQueue,
      clearQueue,
      close,
      startJam,
      joinJam,
      leaveJam,
      resyncJamAudio,
      clearJamError,
    }),
    [
      current,
      queue,
      index,
      isPlaying,
      position,
      duration,
      volume,
      muted,
      shuffle,
      repeat,
      liked,
      history,
      lastError,
      jam,
      jamRole,
      jamMemberId,
      jamError,
      jamBusy,
      jamNeedsTapSync,
      jamConnectionState,
      jamSyncing,
      canControlPlayback,
      playTrack,
      toggle,
      next,
      prev,
      seek,
      seekBy,
      setVolume,
      toggleMute,
      setShuffle,
      cycleRepeat,
      toggleLike,
      isLiked,
      removeFromQueue,
      clearQueue,
      close,
      startJam,
      joinJam,
      leaveJam,
      resyncJamAudio,
      clearJamError,
    ],
  );

  return (
    <PlayerContext.Provider value={value}>
      {children}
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
