"use client";

import { createContext, useContext } from "react";
import type { JamPublicState } from "@/lib/echofy/jam-types";
import type { EchofyTrack } from "@/lib/echofy/types";

export type RepeatMode = "off" | "all" | "one";
export type JamRole = "host" | "listener" | null;
export type JamConnectionState = "idle" | "connected" | "reconnecting" | "offline";

export type EchofyPlayerContextValue = {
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
  jam: JamPublicState | null;
  jamRole: JamRole;
  jamMemberId: string | null;
  jamError: string | null;
  jamBusy: boolean;
  jamNeedsTapSync: boolean;
  jamConnectionState: JamConnectionState;
  jamSyncing: boolean;
  canControlPlayback: boolean;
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
  startJam: (hostName?: string) => Promise<string | null>;
  joinJam: (code: string, name?: string) => Promise<boolean>;
  leaveJam: () => Promise<void>;
  resyncJamAudio: () => void;
  clearJamError: () => void;
};

const NOOP = () => {};
const ASYNC_NULL = async () => null;
const ASYNC_FALSE = async () => false;
const ASYNC_VOID = async () => {};

export const EMPTY_ECHOFY_CONTEXT: EchofyPlayerContextValue = {
  current: null,
  queue: [],
  index: -1,
  isPlaying: false,
  position: 0,
  duration: 0,
  volume: 85,
  muted: false,
  shuffle: false,
  repeat: "off",
  liked: [],
  history: [],
  lastError: null,
  jam: null,
  jamRole: null,
  jamMemberId: null,
  jamError: null,
  jamBusy: false,
  jamNeedsTapSync: false,
  jamConnectionState: "idle",
  jamSyncing: false,
  canControlPlayback: true,
  playTrack: NOOP,
  toggle: NOOP,
  next: NOOP,
  prev: NOOP,
  seek: NOOP,
  seekBy: NOOP,
  setVolume: NOOP,
  toggleMute: NOOP,
  setShuffle: NOOP,
  cycleRepeat: NOOP,
  toggleLike: NOOP,
  isLiked: () => false,
  removeFromQueue: NOOP,
  clearQueue: NOOP,
  close: NOOP,
  startJam: ASYNC_NULL,
  joinJam: ASYNC_FALSE,
  leaveJam: ASYNC_VOID,
  resyncJamAudio: NOOP,
  clearJamError: NOOP,
};

export const PlayerContext =
  createContext<EchofyPlayerContextValue>(EMPTY_ECHOFY_CONTEXT);

export function useEchofyPlayer(): EchofyPlayerContextValue {
  return useContext(PlayerContext);
}
