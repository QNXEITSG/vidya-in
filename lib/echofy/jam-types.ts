import type { EchofyTrack } from "./types";

export const JAM_MAX_MEMBERS = 4;

export type JamMember = {
  id: string;
  name: string;
  isHost: boolean;
  joinedAt: number;
};

export type JamPublicState = {
  code: string;
  hostMemberId: string;
  hostName: string;
  members: JamMember[];
  maxMembers: number;
  track: EchofyTrack | null;
  queue: EchofyTrack[];
  index: number;
  isPlaying: boolean;
  /** Playback position (seconds) recorded at `updatedAt`. */
  basePosition: number;
  /** Server timestamp (ms) when `basePosition` & `isPlaying` were recorded. */
  updatedAt: number;
  /** Current server clock (ms) when this snapshot was serialized. */
  serverNow: number;
  ended: boolean;
};

export type JamCreateResponse = {
  jam: JamPublicState;
  memberId: string;
  hostToken: string;
};

export type JamJoinResponse = {
  jam: JamPublicState;
  memberId: string;
};

/**
 * Computes the expected live playback position (seconds) from a Jam snapshot,
 * compensating for clock skew using `serverNow` vs local receipt time.
 */
export function computeJamPosition(
  jam: Pick<JamPublicState, "isPlaying" | "basePosition" | "updatedAt" | "serverNow">,
  localReceivedAtMs: number,
  nowMs = Date.now(),
): number {
  if (!jam.isPlaying) {
    return Math.max(0, jam.basePosition);
  }
  const elapsedSinceSnapshot = Math.max(0, (nowMs - localReceivedAtMs) / 1000);
  const serverDelta = Math.max(0, (jam.serverNow - jam.updatedAt) / 1000);
  return Math.max(0, jam.basePosition + serverDelta + elapsedSinceSnapshot);
}
