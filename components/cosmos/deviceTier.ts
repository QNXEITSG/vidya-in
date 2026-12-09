export type QualityTier = {
  isWeakDevice: boolean;
  dpr: [number, number];
  starCount: number;
  titleStep: number; // pixel sampling stride for 3D particle title
  reducedMotion: boolean;
};

/**
 * Adaptive 3D budget for 60fps on desktop and smooth rendering on mid-range Android.
 */
export function detectQualityTier(): QualityTier {
  if (typeof window === "undefined") {
    return {
      isWeakDevice: false,
      dpr: [1, 1.5],
      starCount: 1600,
      titleStep: 3,
      reducedMotion: false,
    };
  }

  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  const cores = navigator.hardwareConcurrency || 4;
  const mem =
    (navigator as Navigator & { deviceMemory?: number }).deviceMemory || 4;
  const smallViewport = window.innerWidth < 768;
  const isWeakDevice = cores <= 4 || mem <= 4 || smallViewport;

  return {
    isWeakDevice,
    dpr: isWeakDevice ? [1, 1.35] : [1, 1.75],
    starCount: reducedMotion ? 900 : isWeakDevice ? 1100 : 2400,
    titleStep: isWeakDevice ? 4 : 3,
    reducedMotion,
  };
}
