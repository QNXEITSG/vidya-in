import { beforeEach, describe, expect, it } from "vitest";
import {
  clearAllJamsForTest,
  createJam,
  heartbeatJam,
  isValidJamCode,
  joinJam,
  leaveOrEndJam,
  syncJamAsHost,
} from "./jam-store";
import { computeJamPosition, JAM_MAX_MEMBERS } from "./jam-types";
import type { EchofyTrack } from "./types";

const SAMPLE_TRACK: EchofyTrack = {
  videoId: "abc123",
  title: "Midnight Raga",
  artist: "VIDYA Studio",
  thumbnail: "https://example.com/thumb.jpg",
  kind: "song",
};

describe("Echofy Jam Store", () => {
  beforeEach(() => {
    clearAllJamsForTest();
  });

  it("creates a Jam with a 6-digit code and host slot", () => {
    const created = createJam({ hostName: "Anmol", track: SAMPLE_TRACK });
    expect(isValidJamCode(created.jam.code)).toBe(true);
    expect(created.jam.members).toHaveLength(1);
    expect(created.jam.members[0]?.isHost).toBe(true);
    expect(created.jam.maxMembers).toBe(JAM_MAX_MEMBERS);
    expect(created.hostToken.length).toBeGreaterThan(10);
  });

  it("allows up to 4 people total and rejects the 5th joiner", () => {
    const created = createJam({ hostName: "Host" });
    const code = created.jam.code;

    const j2 = joinJam({ code, name: "User 2" });
    const j3 = joinJam({ code, name: "User 3" });
    const j4 = joinJam({ code, name: "User 4" });
    expect(j4.jam.members).toHaveLength(4);

    // Rejoining with existing memberId succeeds without exceeding cap
    const rejoin = joinJam({ code, memberId: j2.memberId });
    expect(rejoin.jam.members).toHaveLength(4);

    // 5th distinct person is rejected with 409
    expect(() => joinJam({ code, name: "User 5" })).toThrow(/full/i);
    expect(j3.memberId).not.toBe(j4.memberId);
  });

  it("allows only the host to sync playback & timestamp", () => {
    const created = createJam({ hostName: "Host" });
    const code = created.jam.code;
    joinJam({ code, name: "Listener" });

    expect(() =>
      syncJamAsHost({
        code,
        hostToken: "wrong-token",
        track: SAMPLE_TRACK,
        queue: [SAMPLE_TRACK],
        index: 0,
        isPlaying: true,
        position: 42,
      }),
    ).toThrow(/creator/i);

    const synced = syncJamAsHost({
      code,
      hostToken: created.hostToken,
      track: SAMPLE_TRACK,
      queue: [SAMPLE_TRACK],
      index: 0,
      isPlaying: true,
      position: 42,
    });
    expect(synced.track?.videoId).toBe("abc123");
    expect(synced.basePosition).toBe(42);
    expect(synced.isPlaying).toBe(true);

    const livePos = computeJamPosition(
      { ...synced, serverNow: synced.updatedAt + 2000 },
      10_000,
      11_500,
    );
    expect(livePos).toBeCloseTo(45.5, 2);
  });

  it("ends the Jam for everyone when the host leaves", () => {
    const created = createJam({ hostName: "Host" });
    const listener = joinJam({ code: created.jam.code, name: "Listener" });

    const hb = heartbeatJam({ code: created.jam.code, memberId: listener.memberId });
    expect(hb.ended).toBe(false);

    const ended = leaveOrEndJam({
      code: created.jam.code,
      hostToken: created.hostToken,
    });
    expect(ended?.ended).toBe(true);
    expect(() => joinJam({ code: created.jam.code, name: "Late" })).toThrow();
  });
});
