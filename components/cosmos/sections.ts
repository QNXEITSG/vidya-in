export type JourneySectionId =
  | "hero"
  | "solar-system"
  | "black-holes"
  | "galaxies"
  | "missions"
  | "finale";

export type CameraWaypoint = {
  id: JourneySectionId;
  code: string;
  label: string;
  location: string;
  stopAt: number; // 0..1 normalized scroll progress
  cameraPos: [number, number, number];
  lookAt: [number, number, number];
  distanceKm: number;
  distanceLabel: string;
};

/**
 * Continuous outward flight waypoints from Low Earth Orbit -> Solar System ->
 * Black Holes -> Deep Galaxies -> Missions Horizon -> Cosmic Web Finale.
 * Visual spacings are compressed for interactive exploration; real distances
 * are displayed in the telemetry HUD.
 */
export const JOURNEY_SECTIONS: CameraWaypoint[] = [
  {
    id: "hero",
    code: "01",
    label: "Launch",
    location: "Earth Orbit · Departure",
    stopAt: 0,
    cameraPos: [0, 0.3, 15.5],
    lookAt: [0, 0, 0],
    distanceKm: 400,
    distanceLabel: "400 km from Earth",
  },
  {
    id: "solar-system",
    code: "02",
    label: "Solar System",
    location: "Heliosphere · 8 Worlds",
    stopAt: 0.2,
    cameraPos: [0, 7.2, -16],
    lookAt: [0, 0, -28],
    distanceKm: 4_500_000_000,
    distanceLabel: "30.1 AU · Neptune Orbit",
  },
  {
    id: "black-holes",
    code: "03",
    label: "Black Holes",
    location: "Relativistic Gravity Wells",
    stopAt: 0.4,
    cameraPos: [0, 2.4, -52],
    lookAt: [0, 0, -68],
    distanceKm: 2.46e17,
    distanceLabel: "26,000 ly · Galactic Core",
  },
  {
    id: "galaxies",
    code: "04",
    label: "Galaxies",
    location: "Local Group & Beyond",
    stopAt: 0.6,
    cameraPos: [0, 3.2, -88],
    lookAt: [0, 0, -106],
    distanceKm: 2.17e20,
    distanceLabel: "23M ly · Deep Extragalactic",
  },
  {
    id: "missions",
    code: "05",
    label: "Missions",
    location: "Humanity's Spacecraft",
    stopAt: 0.8,
    cameraPos: [0, 1.5, -124],
    lookAt: [0, 0, -140],
    distanceKm: 2.46e10,
    distanceLabel: "165+ AU · Interstellar Medium",
  },
  {
    id: "finale",
    code: "06",
    label: "Cosmic Web",
    location: "Large-Scale Filaments",
    stopAt: 1,
    cameraPos: [0, 5.5, -158],
    lookAt: [0, 0, -182],
    distanceKm: 4.35e23,
    distanceLabel: "46.5B ly · Observable Horizon",
  },
];

/** Format continuous cosmic distance from DOM-calibrated scroll progress (0..1). */
export function formatTelemetryDistance(
  progress: number,
  stops?: number[],
): {
  section: CameraWaypoint;
  distanceText: string;
} {
  const sArr =
    stops && stops.length === JOURNEY_SECTIONS.length
      ? stops
      : JOURNEY_SECTIONS.map((s) => s.stopAt);

  const clamped = Math.max(0, Math.min(1, progress));
  let activeIdx = 0;

  for (let i = 0; i < JOURNEY_SECTIONS.length; i++) {
    const threshold = i === 0 ? 0 : Math.max(0.01, sArr[i] - 0.045);
    if (clamped >= threshold) {
      activeIdx = i;
    }
  }

  const active = JOURNEY_SECTIONS[activeIdx];
  const s0 = sArr[0] ?? 0;
  const s1 = sArr[1] ?? 0.2;
  const s2 = sArr[2] ?? 0.4;
  const s3 = sArr[3] ?? 0.6;
  const s4 = sArr[4] ?? 0.8;
  const s5 = sArr[5] ?? 1.0;

  if (clamped <= s0 + (s1 - s0) * 0.45) {
    const t = Math.max(0, (clamped - s0) / Math.max(0.02, (s1 - s0) * 0.45));
    const km = Math.round(400 + t * 384_000);
    return { section: active, distanceText: `${km.toLocaleString("en-US")} km` };
  }
  if (clamped < s2 - 0.02) {
    const start = s0 + (s1 - s0) * 0.45;
    const t = Math.max(0, Math.min(1, (clamped - start) / Math.max(0.05, s2 - start)));
    const au = (0.0026 + t * 39.5).toFixed(2);
    return { section: active, distanceText: `${au} AU` };
  }
  if (clamped < s3 - 0.02) {
    const t = Math.max(0, Math.min(1, (clamped - s2 + 0.02) / Math.max(0.05, s3 - s2)));
    const ly = Math.round(4.24 + t * 26_000);
    return {
      section: active,
      distanceText: `${ly.toLocaleString("en-US")} ly`,
    };
  }
  if (clamped < s4 - 0.02) {
    const t = Math.max(0, Math.min(1, (clamped - s3 + 0.02) / Math.max(0.05, s4 - s3)));
    const mly = (0.16 + t * 53.3).toFixed(1);
    return { section: active, distanceText: `${mly} Mly` };
  }
  if (clamped < s5 - 0.03) {
    const t = Math.max(0, Math.min(1, (clamped - s4 + 0.02) / Math.max(0.05, s5 - s4)));
    const au = (1.0 + t * 165).toFixed(1);
    return {
      section: active,
      distanceText: `${au} AU · Probe Track`,
    };
  }
  const t = Math.max(0, Math.min(1, (clamped - (s5 - 0.03)) / Math.max(0.03, 1 - (s5 - 0.03))));
  const bly = (0.5 + t * 46.0).toFixed(1);
  return { section: active, distanceText: `${bly} Gly` };
}

export function computeMissionStage(m: number) {
  if (m < 0.2) {
    const tMinus = Math.max(0, Math.ceil((1 - m / 0.2) * 10));
    return {
      phase: "COUNTDOWN",
      code: `T-${tMinus}s`,
      stageSeparated: false,
      fairingOpen: false,
    };
  }
  if (m < 0.5) {
    return {
      phase: "LIFTOFF & ASCENT",
      code: "STAGE 1 BURN",
      stageSeparated: false,
      fairingOpen: false,
    };
  }
  if (m < 0.74) {
    return {
      phase: "STAGE SEPARATION",
      code: "MECO · STAGE 2",
      stageSeparated: true,
      fairingOpen: false,
    };
  }
  return {
    phase: "PAYLOAD DEPLOYMENT",
    code: "DEEP SPACE CRUISE",
    stageSeparated: true,
    fairingOpen: true,
  };
}
