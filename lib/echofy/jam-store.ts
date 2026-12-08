import crypto from "node:crypto";
import type { EchofyTrack } from "./types";
import {
  JAM_MAX_MEMBERS,
  type JamCreateResponse,
  type JamJoinResponse,
  type JamMember,
  type JamPublicState,
} from "./jam-types";

type InternalMember = JamMember & {
  lastSeen: number;
};

type InternalRoom = {
  code: string;
  hostMemberId: string;
  hostToken: string;
  members: Map<string, InternalMember>;
  track: EchofyTrack | null;
  queue: EchofyTrack[];
  index: number;
  isPlaying: boolean;
  basePosition: number;
  updatedAt: number;
  ended: boolean;
  listeners: Set<(state: JamPublicState) => void>;
};

const STALE_MEMBER_MS = 45_000;
const ENDED_ROOM_TTL_MS = 60_000;

declare global {
  // eslint-disable-next-line no-var
  var __vidyaEchofyJams: Map<string, InternalRoom> | undefined;
}

function getRooms(): Map<string, InternalRoom> {
  if (!globalThis.__vidyaEchofyJams) {
    globalThis.__vidyaEchofyJams = new Map();
  }
  return globalThis.__vidyaEchofyJams;
}

function generateUniqueCode(rooms: Map<string, InternalRoom>): string {
  for (let i = 0; i < 30; i += 1) {
    const code = String(crypto.randomInt(100_000, 1_000_000));
    if (!rooms.has(code)) return code;
  }
  throw new Error("Could not allocate a unique 6-digit Jam code.");
}

function cleanName(name: string | undefined, fallback: string): string {
  const trimmed = (name ?? "").replace(/\s+/g, " ").trim().slice(0, 24);
  return trimmed || fallback;
}

function pruneRoom(room: InternalRoom, now = Date.now()): boolean {
  let changed = false;
  for (const [id, m] of room.members) {
    // Keep the host alive longer unless they explicitly leave/end,
    // and prune inactive listeners after STALE_MEMBER_MS.
    const limit = m.isHost ? STALE_MEMBER_MS * 4 : STALE_MEMBER_MS;
    if (now - m.lastSeen > limit) {
      room.members.delete(id);
      changed = true;
      if (id === room.hostMemberId) {
        room.ended = true;
      }
    }
  }
  return changed;
}

function cleanupExpiredRooms(rooms: Map<string, InternalRoom>, now = Date.now()) {
  for (const [code, room] of rooms) {
    if (room.ended && now - room.updatedAt > ENDED_ROOM_TTL_MS) {
      rooms.delete(code);
      continue;
    }
    if (!room.ended && room.members.size === 0 && now - room.updatedAt > ENDED_ROOM_TTL_MS) {
      rooms.delete(code);
    }
  }
}

export function serializeRoom(room: InternalRoom, now = Date.now()): JamPublicState {
  const host = room.members.get(room.hostMemberId);
  return {
    code: room.code,
    hostMemberId: room.hostMemberId,
    hostName: host?.name ?? "Host",
    members: Array.from(room.members.values()).map(({ id, name, isHost, joinedAt }) => ({
      id,
      name,
      isHost,
      joinedAt,
    })),
    maxMembers: JAM_MAX_MEMBERS,
    track: room.track,
    queue: room.queue,
    index: room.index,
    isPlaying: room.isPlaying,
    basePosition: room.basePosition,
    updatedAt: room.updatedAt,
    serverNow: now,
    ended: room.ended,
  };
}

function broadcast(room: InternalRoom) {
  const snapshot = serializeRoom(room);
  for (const listener of room.listeners) {
    try {
      listener(snapshot);
    } catch {
      // ignore broken stream listeners
    }
  }
}

export function isValidJamCode(code: string): boolean {
  return /^\d{6}$/.test(code.trim());
}

export class JamError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export function createJam(params: {
  hostName?: string;
  track?: EchofyTrack | null;
  queue?: EchofyTrack[];
  index?: number;
  isPlaying?: boolean;
  position?: number;
}): JamCreateResponse {
  const rooms = getRooms();
  const now = Date.now();
  cleanupExpiredRooms(rooms, now);

  const code = generateUniqueCode(rooms);
  const hostMemberId = `m_${crypto.randomBytes(6).toString("hex")}`;
  const hostToken = crypto.randomBytes(18).toString("hex");
  const hostName = cleanName(params.hostName, "Host");

  const queue = Array.isArray(params.queue) ? params.queue.slice(0, 100) : [];
  const track = params.track ?? null;
  const index =
    typeof params.index === "number" && Number.isFinite(params.index)
      ? Math.max(-1, Math.min(queue.length - 1, Math.trunc(params.index)))
      : track
        ? Math.max(0, queue.findIndex((t) => t.videoId === track.videoId))
        : -1;

  const room: InternalRoom = {
    code,
    hostMemberId,
    hostToken,
    members: new Map([
      [
        hostMemberId,
        {
          id: hostMemberId,
          name: hostName,
          isHost: true,
          joinedAt: now,
          lastSeen: now,
        },
      ],
    ]),
    track,
    queue,
    index,
    isPlaying: Boolean(params.isPlaying && track),
    basePosition:
      typeof params.position === "number" && Number.isFinite(params.position)
        ? Math.max(0, params.position)
        : 0,
    updatedAt: now,
    ended: false,
    listeners: new Set(),
  };

  rooms.set(code, room);
  return {
    jam: serializeRoom(room, now),
    memberId: hostMemberId,
    hostToken,
  };
}

export function joinJam(params: {
  code: string;
  name?: string;
  memberId?: string;
}): JamJoinResponse {
  const cleanCode = params.code.trim();
  if (!isValidJamCode(cleanCode)) {
    throw new JamError("Enter a valid 6-digit Jam code.", 400);
  }
  const rooms = getRooms();
  const room = rooms.get(cleanCode);
  if (!room || room.ended) {
    throw new JamError("No active Jam found with that 6-digit code.", 404);
  }

  const now = Date.now();
  pruneRoom(room, now);
  if (room.ended) {
    throw new JamError("This Jam has ended.", 404);
  }

  // Reclaim slot if caller provides an existing memberId in this room
  if (params.memberId && room.members.has(params.memberId)) {
    const existing = room.members.get(params.memberId)!;
    existing.lastSeen = now;
    if (params.name?.trim()) {
      existing.name = cleanName(params.name, existing.name);
    }
    broadcast(room);
    return { jam: serializeRoom(room, now), memberId: existing.id };
  }

  if (room.members.size >= JAM_MAX_MEMBERS) {
    throw new JamError(
      `This Jam is full (max ${JAM_MAX_MEMBERS} people).`,
      409,
    );
  }

  const memberId = `m_${crypto.randomBytes(6).toString("hex")}`;
  const defaultLabel = `Listener ${room.members.size}`;
  const memberName = cleanName(params.name, defaultLabel);

  room.members.set(memberId, {
    id: memberId,
    name: memberName,
    isHost: false,
    joinedAt: now,
    lastSeen: now,
  });

  broadcast(room);
  return {
    jam: serializeRoom(room, now),
    memberId,
  };
}

export function getJamState(code: string): JamPublicState {
  const cleanCode = code.trim();
  if (!isValidJamCode(cleanCode)) {
    throw new JamError("Invalid 6-digit Jam code.", 400);
  }
  const room = getRooms().get(cleanCode);
  if (!room) {
    throw new JamError("Jam not found.", 404);
  }
  const now = Date.now();
  if (pruneRoom(room, now)) {
    broadcast(room);
  }
  return serializeRoom(room, now);
}

export function syncJamAsHost(params: {
  code: string;
  hostToken: string;
  track: EchofyTrack | null;
  queue: EchofyTrack[];
  index: number;
  isPlaying: boolean;
  position: number;
}): JamPublicState {
  const cleanCode = params.code.trim();
  const room = getRooms().get(cleanCode);
  if (!room || room.ended) {
    throw new JamError("Jam not found or already ended.", 404);
  }
  if (!params.hostToken || params.hostToken !== room.hostToken) {
    throw new JamError("Only the Jam creator can control playback.", 403);
  }

  const now = Date.now();
  const host = room.members.get(room.hostMemberId);
  if (host) host.lastSeen = now;

  room.track = params.track ?? null;
  room.queue = Array.isArray(params.queue) ? params.queue.slice(0, 100) : [];
  room.index = Number.isFinite(params.index)
    ? Math.max(-1, Math.min(room.queue.length - 1, Math.trunc(params.index)))
    : -1;
  room.isPlaying = Boolean(params.isPlaying && room.track);
  room.basePosition = Number.isFinite(params.position)
    ? Math.max(0, params.position)
    : 0;
  room.updatedAt = now;

  broadcast(room);
  return serializeRoom(room, now);
}

export function heartbeatJam(params: {
  code: string;
  memberId: string;
  hostToken?: string;
  isPlaying?: boolean;
  position?: number;
}): JamPublicState {
  const cleanCode = params.code.trim();
  const room = getRooms().get(cleanCode);
  if (!room) {
    throw new JamError("Jam not found.", 404);
  }
  const now = Date.now();
  const member = room.members.get(params.memberId);
  if (member) {
    member.lastSeen = now;
  }

  // If the host sends an authoritative timestamp heartbeat while playing, keep
  // basePosition fresh without interrupting SSE unless drift is meaningful.
  if (
    !room.ended &&
    params.hostToken &&
    params.hostToken === room.hostToken &&
    typeof params.position === "number" &&
    Number.isFinite(params.position)
  ) {
    const host = room.members.get(room.hostMemberId);
    if (host) host.lastSeen = now;
    const expected = room.isPlaying
      ? room.basePosition + Math.max(0, (now - room.updatedAt) / 1000)
      : room.basePosition;
    const nextPlay =
      typeof params.isPlaying === "boolean"
        ? Boolean(params.isPlaying && room.track)
        : room.isPlaying;
    const posChanged = Math.abs(expected - params.position) > 1.25;
    const playChanged = nextPlay !== room.isPlaying;
    room.isPlaying = nextPlay;
    room.basePosition = Math.max(0, params.position);
    room.updatedAt = now;
    if (posChanged || playChanged) {
      broadcast(room);
    }
  }

  if (pruneRoom(room, now)) {
    broadcast(room);
  }
  return serializeRoom(room, now);
}

export function leaveOrEndJam(params: {
  code: string;
  memberId?: string;
  hostToken?: string;
}): JamPublicState | null {
  const cleanCode = params.code.trim();
  const rooms = getRooms();
  const room = rooms.get(cleanCode);
  if (!room) return null;

  const now = Date.now();
  const isHostLeaving =
    (params.hostToken && params.hostToken === room.hostToken) ||
    (params.memberId && params.memberId === room.hostMemberId);

  if (isHostLeaving) {
    room.ended = true;
    room.isPlaying = false;
    room.updatedAt = now;
    room.members.clear();
    broadcast(room);
    return serializeRoom(room, now);
  }

  if (params.memberId && room.members.delete(params.memberId)) {
    broadcast(room);
  }
  return serializeRoom(room, now);
}

export function subscribeJam(
  code: string,
  listener: (state: JamPublicState) => void,
): () => void {
  const room = getRooms().get(code.trim());
  if (!room) return () => {};
  room.listeners.add(listener);
  return () => {
    room.listeners.delete(listener);
  };
}

export function clearAllJamsForTest() {
  getRooms().clear();
}
