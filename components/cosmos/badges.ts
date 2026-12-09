const STORAGE_KEY = "vidya-space-discoveries-v1";

export type DiscoveryBadge = {
  id: string;
  label: string;
  category: "planet" | "black-hole" | "galaxy" | "mission" | "milestone";
};

export const DISCOVERY_CATALOG: DiscoveryBadge[] = [
  { id: "hero-launch", label: "Cleared For Departure", category: "milestone" },
  { id: "mercury", label: "Mercury", category: "planet" },
  { id: "venus", label: "Venus", category: "planet" },
  { id: "earth", label: "Earth", category: "planet" },
  { id: "mars", label: "Mars", category: "planet" },
  { id: "jupiter", label: "Jupiter", category: "planet" },
  { id: "saturn", label: "Saturn", category: "planet" },
  { id: "uranus", label: "Uranus", category: "planet" },
  { id: "neptune", label: "Neptune", category: "planet" },
  { id: "sagA", label: "Sagittarius A*", category: "black-hole" },
  { id: "cygnusX1", label: "Cygnus X-1", category: "black-hole" },
  { id: "ton618", label: "TON 618", category: "black-hole" },
  { id: "milkyWay", label: "Milky Way", category: "galaxy" },
  { id: "m87", label: "Messier 87", category: "galaxy" },
  { id: "lmc", label: "Large Magellanic Cloud", category: "galaxy" },
  { id: "chandrayaan3", label: "Chandrayaan-3", category: "mission" },
  { id: "adityaL1", label: "Aditya-L1", category: "mission" },
  { id: "voyager1", label: "Voyager 1", category: "mission" },
];

export function loadDiscoveries(): string[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === "string")
      : [];
  } catch {
    return [];
  }
}

export function saveDiscovery(id: string): string[] {
  const existing = loadDiscoveries();
  if (existing.includes(id)) return existing;
  const next = [...existing, id];
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // storage quota / private mode fallback
  }
  return next;
}
