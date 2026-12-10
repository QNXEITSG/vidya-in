// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  readVersionedStorage,
  safeJsonParse,
  safeLocalGet,
  safeLocalRemove,
  safeLocalSet,
  writeVersionedStorage,
} from "./storage";

describe("versioned browser storage helpers", () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

  it("writes and reads versioned payloads safely", () => {
    const res = writeVersionedStorage("vidya-test-v2", 2, { count: 42 });
    expect(res).toEqual({ ok: true });

    const loaded = readVersionedStorage({
      key: "vidya-test-v2",
      currentVersion: 2,
      fallback: { count: 0 },
    });
    expect(loaded).toEqual({ count: 42 });
  });

  it("migrates older schemas and legacy keys without crashing on malformed JSON", () => {
    window.localStorage.setItem("vidya-legacy-v1", JSON.stringify({ items: ["a"] }));
    const migratedFromLegacy = readVersionedStorage<{ items: string[] }>({
      key: "vidya-new-v2",
      currentVersion: 2,
      fallback: { items: [] },
      legacyKeys: [() => safeJsonParse<{ items: string[] }>(safeLocalGet("vidya-legacy-v1"))],
    });
    expect(migratedFromLegacy).toEqual({ items: ["a"] });

    window.localStorage.setItem(
      "vidya-up-v2",
      JSON.stringify({ version: 1, data: { oldValue: 7 } }),
    );
    const migratedVersion = readVersionedStorage<{ value: number }>({
      key: "vidya-up-v2",
      currentVersion: 2,
      fallback: { value: 0 },
      migrate: (raw, foundVersion) => {
        if (foundVersion === 1 && raw && typeof raw === "object" && "oldValue" in raw) {
          return { value: Number((raw as { oldValue: number }).oldValue) * 2 };
        }
        return null;
      },
    });
    expect(migratedVersion).toEqual({ value: 14 });

    window.localStorage.setItem("vidya-corrupt", "{not-json");
    const corrupt = readVersionedStorage({
      key: "vidya-corrupt",
      currentVersion: 1,
      fallback: { safe: true },
    });
    expect(corrupt).toEqual({ safe: true });
    safeLocalRemove("vidya-corrupt");
    expect(safeLocalGet("vidya-corrupt")).toBeNull();
  });

  it("handles QuotaExceededError gracefully", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("Quota exceeded", "QuotaExceededError");
    });
    expect(safeLocalSet("any", "val")).toEqual({ ok: false, reason: "quota" });
  });
});
