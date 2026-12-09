export type StorageWriteResult =
  | { ok: true }
  | { ok: false; reason: "quota" | "unavailable" };

export function safeLocalGet(key: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function safeLocalSet(key: string, value: string): StorageWriteResult {
  if (typeof window === "undefined") return { ok: false, reason: "unavailable" };
  try {
    window.localStorage.setItem(key, value);
    return { ok: true };
  } catch (err) {
    const isQuota =
      err instanceof DOMException &&
      (err.name === "QuotaExceededError" ||
        err.name === "NS_ERROR_DOM_QUOTA_REACHED" ||
        err.code === 22);
    return { ok: false, reason: isQuota ? "quota" : "unavailable" };
  }
}

export function safeLocalRemove(key: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    // ignore storage errors in restricted environments
  }
}

export function safeJsonParse<T>(raw: string | null): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export type VersionedPayload<T> = {
  version: number;
  data: T;
};

/**
 * Reads a versioned payload from localStorage, migrating older schemas or
 * legacy keys safely without throwing on malformed JSON.
 */
export function readVersionedStorage<T>(options: {
  key: string;
  currentVersion: number;
  fallback: T;
  migrate?: (rawParsed: unknown, foundVersion: number) => T | null;
  legacyKeys?: Array<() => T | null>;
}): T {
  const raw = safeLocalGet(options.key);
  if (raw) {
    const parsed = safeJsonParse<VersionedPayload<T>>(raw);
    if (
      parsed &&
      typeof parsed === "object" &&
      parsed.version === options.currentVersion &&
      "data" in parsed
    ) {
      return parsed.data;
    }
    if (parsed && typeof parsed === "object" && options.migrate) {
      const foundVersion =
        typeof (parsed as { version?: unknown }).version === "number"
          ? ((parsed as { version: number }).version)
          : 0;
      const migrated = options.migrate(
        "data" in parsed ? parsed.data : parsed,
        foundVersion,
      );
      if (migrated !== null) {
        writeVersionedStorage(options.key, options.currentVersion, migrated);
        return migrated;
      }
    }
  }

  if (options.legacyKeys) {
    for (const reader of options.legacyKeys) {
      const legacyVal = reader();
      if (legacyVal !== null) {
        writeVersionedStorage(options.key, options.currentVersion, legacyVal);
        return legacyVal;
      }
    }
  }

  return options.fallback;
}

export function writeVersionedStorage<T>(
  key: string,
  version: number,
  data: T,
): StorageWriteResult {
  try {
    const serialized = JSON.stringify({ version, data } satisfies VersionedPayload<T>);
    return safeLocalSet(key, serialized);
  } catch {
    return { ok: false, reason: "unavailable" };
  }
}
