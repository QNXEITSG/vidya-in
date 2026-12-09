export type QualityLevel = "low" | "medium" | "high";

export type QualityTier = {
  level: QualityLevel;
  isWeakDevice: boolean;
  dpr: [number, number];
  starCount: number;
  titleStep: number;
  reducedMotion: boolean;
};

/**
 * Adaptive 3D budget targeting 60fps on desktop and 30+fps on mid-range Android,
 * with manual override ("low" | "medium" | "high").
 */
export function buildQualityTier(
  level: QualityLevel,
  reducedMotion: boolean,
): QualityTier {
  if (level === "low") {
    return {
      level: "low",
      isWeakDevice: true,
      dpr: [1, 1.15],
      starCount: reducedMotion ? 600 : 850,
      titleStep: 5,
      reducedMotion,
    };
  }
  if (level === "medium") {
    return {
      level: "medium",
      isWeakDevice: true,
      dpr: [1, 1.4],
      starCount: reducedMotion ? 850 : 1400,
      titleStep: 4,
      reducedMotion,
    };
  }
  return {
    level: "high",
    isWeakDevice: false,
    dpr: [1, 1.75],
    starCount: reducedMotion ? 1000 : 2400,
    titleStep: 3,
    reducedMotion,
  };
}

export function detectQualityTier(
  override?: QualityLevel,
  batterySaver = false,
): QualityTier {
  if (typeof window === "undefined") {
    return buildQualityTier(override ?? "medium", false);
  }

  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;

  if (override) {
    return buildQualityTier(override, reducedMotion);
  }

  const cores = navigator.hardwareConcurrency || 4;
  const mem =
    (navigator as Navigator & { deviceMemory?: number }).deviceMemory || 4;
  const smallViewport = window.innerWidth < 768;

  if (batterySaver || reducedMotion || cores <= 2 || mem <= 2) {
    return buildQualityTier("low", reducedMotion);
  }
  if (cores <= 4 || mem <= 4 || smallViewport) {
    return buildQualityTier("medium", reducedMotion);
  }
  return buildQualityTier("high", reducedMotion);
}

export async function detectBatterySaver(): Promise<boolean> {
  if (typeof navigator === "undefined") return false;
  const nav = navigator as Navigator & {
    getBattery?: () => Promise<{ charging: boolean; level: number }>;
  };
  if (typeof nav.getBattery !== "function") return false;
  try {
    const bat = await nav.getBattery();
    return !bat.charging && bat.level <= 0.25;
  } catch {
    return false;
  }
}

export function hasWebGLSupport(): boolean {
  if (typeof document === "undefined") return true;
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      canvas.getContext("webgl2") || canvas.getContext("webgl"),
    );
  } catch {
    return false;
  }
}
