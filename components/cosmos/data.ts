export type InfoEntry = {
  name: string;
  type: string;
  stats: [string, string][];
  fact: string;
  source?: string;
};

export type PlanetSpec = {
  key:
    | "mercury"
    | "venus"
    | "earth"
    | "mars"
    | "jupiter"
    | "saturn"
    | "uranus"
    | "neptune";
  name: string;
  color: string;
  accent: string;
  visualRadius: number;
  orbitRadius: number; // compressed visual radius (artistic, not to scale)
  periodDays: number; // NASA sidereal orbital period in Earth days
  gravityRatio: number; // relative to Earth = 1.0 (NASA Fact Sheet, 1 bar for gas/ice giants)
  axialTiltDeg: number;
  ring?: { inner: number; outer: number; color: string };
  moons?: { radius: number; dist: number; speed: number; color: string }[];
};

export const PLANETS: PlanetSpec[] = [
  {
    key: "mercury",
    name: "Mercury",
    color: "#b7aba0",
    accent: "#d2c5b8",
    visualRadius: 0.19,
    orbitRadius: 1.85,
    periodDays: 87.97,
    gravityRatio: 0.38,
    axialTiltDeg: 0.03,
  },
  {
    key: "venus",
    name: "Venus",
    color: "#e6c38c",
    accent: "#f2d8ae",
    visualRadius: 0.27,
    orbitRadius: 2.55,
    periodDays: 224.7,
    gravityRatio: 0.9,
    axialTiltDeg: 177.4,
  },
  {
    key: "earth",
    name: "Earth",
    color: "#4d9be6",
    accent: "#7dd3ff",
    visualRadius: 0.29,
    orbitRadius: 3.35,
    periodDays: 365.25,
    gravityRatio: 1.0,
    axialTiltDeg: 23.4,
    moons: [{ radius: 0.075, dist: 0.54, speed: 2.2, color: "#cfd5e2" }],
  },
  {
    key: "mars",
    name: "Mars",
    color: "#d96846",
    accent: "#ff9b76",
    visualRadius: 0.23,
    orbitRadius: 4.15,
    periodDays: 686.98,
    gravityRatio: 0.38,
    axialTiltDeg: 25.2,
    moons: [
      { radius: 0.04, dist: 0.38, speed: 3.4, color: "#c2b6ab" },
      { radius: 0.03, dist: 0.49, speed: 2.1, color: "#ab9f95" },
    ],
  },
  {
    key: "jupiter",
    name: "Jupiter",
    color: "#dfb284",
    accent: "#f2cfa9",
    visualRadius: 0.62,
    orbitRadius: 5.55,
    periodDays: 4332.59,
    gravityRatio: 2.36,
    axialTiltDeg: 3.1,
    moons: [
      { radius: 0.065, dist: 0.92, speed: 2.8, color: "#f1d77b" },
      { radius: 0.06, dist: 1.12, speed: 2.0, color: "#dce5f2" },
      { radius: 0.085, dist: 1.34, speed: 1.4, color: "#c5bcae" },
      { radius: 0.075, dist: 1.56, speed: 1.0, color: "#9da2ad" },
    ],
  },
  {
    key: "saturn",
    name: "Saturn",
    color: "#e6cf99",
    accent: "#f5e3b8",
    visualRadius: 0.52,
    orbitRadius: 7.05,
    periodDays: 10759,
    gravityRatio: 0.92,
    axialTiltDeg: 26.7,
    ring: { inner: 0.68, outer: 1.24, color: "#dec99b" },
    moons: [{ radius: 0.08, dist: 1.48, speed: 1.2, color: "#e5ba73" }],
  },
  {
    key: "uranus",
    name: "Uranus",
    color: "#93d8de",
    accent: "#b8ecf0",
    visualRadius: 0.38,
    orbitRadius: 8.35,
    periodDays: 30687,
    gravityRatio: 0.89,
    axialTiltDeg: 97.8,
    ring: { inner: 0.5, outer: 0.66, color: "#9fd6e0" },
  },
  {
    key: "neptune",
    name: "Neptune",
    color: "#5273e0",
    accent: "#86a2ff",
    visualRadius: 0.37,
    orbitRadius: 9.5,
    periodDays: 60190,
    gravityRatio: 1.12,
    axialTiltDeg: 28.3,
    moons: [{ radius: 0.065, dist: 0.68, speed: 1.6, color: "#cad8eb" }],
  },
];

export type BlackHoleSpec = {
  key: "sagA" | "cygnusX1" | "ton618";
  name: string;
  subtitle: string;
  massSolar: string;
  schwarzschildKm: string;
  distance: string;
  diskInnerColor: string;
  diskOuterColor: string;
  fact: string;
  source: string;
};

export const BLACK_HOLES: BlackHoleSpec[] = [
  {
    key: "sagA",
    name: "Sagittarius A*",
    subtitle: "Supermassive · Milky Way Core",
    massSolar: "~4.3 Million Suns",
    schwarzschildKm: "~12.7 Million km",
    distance: "26,670 light-years",
    diskInnerColor: "#ffe4b8",
    diskOuterColor: "#d96e3a",
    fact: "Imaged directly by the Event Horizon Telescope in 2022; the star S2 whips past it at nearly 7,650 km/s (~2.55% the speed of light).",
    source: "NASA / Event Horizon Telescope",
  },
  {
    key: "cygnusX1",
    name: "Cygnus X-1",
    subtitle: "Stellar-Mass · X-Ray Binary",
    massSolar: "~21.2 Suns",
    schwarzschildKm: "~62.6 km",
    distance: "~7,200 light-years",
    diskInnerColor: "#e6f6ff",
    diskOuterColor: "#3d8ee6",
    fact: "One of the strongest X-ray sources seen from Earth, siphoning stellar wind from its blue supergiant companion HDE 226868.",
    source: "NASA Chandra / Science (Miller-Jones et al.)",
  },
  {
    key: "ton618",
    name: "TON 618",
    subtitle: "Ultramassive Quasar",
    massSolar: "~66 Billion Suns",
    schwarzschildKm: "~195 Billion km (~1,300 AU)",
    distance: "~10.4 Billion light-years",
    diskInnerColor: "#fff1d0",
    diskOuterColor: "#b85cff",
    fact: "Among the largest known black holes: a beam of light takes over two weeks to cross its event horizon diameter.",
    source: "NASA Extragalactic Database (NED)",
  },
];

export type GalaxySpec = {
  key: "milkyWay" | "m87" | "lmc";
  morphology: "spiral" | "elliptical" | "irregular";
  morphologyLabel: string;
  name: string;
  diameter: string;
  stars: string;
  distance: string;
  coreColor: string;
  outerColor: string;
  fact: string;
  source: string;
};

export const GALAXIES: GalaxySpec[] = [
  {
    key: "milkyWay",
    morphology: "spiral",
    morphologyLabel: "Spiral (SBbc)",
    name: "Milky Way",
    diameter: "~105,700 light-years",
    stars: "100–400 Billion",
    distance: "Home Galaxy",
    coreColor: "#ffdca8",
    outerColor: "#7dd3ff",
    fact: "Our barred spiral galaxy features curved logarithmic star-forming arms; the Solar System orbits its center roughly every 230 million years.",
    source: "NASA Imagine the Universe",
  },
  {
    key: "m87",
    morphology: "elliptical",
    morphologyLabel: "Elliptical (E0p)",
    name: "Messier 87",
    diameter: "~132,000 light-years",
    stars: "~1+ Trillion",
    distance: "~53.5 Million light-years",
    coreColor: "#ffe8bd",
    outerColor: "#e8a864",
    fact: "A giant elliptical galaxy in the Virgo Cluster hosting over 12,000 globular clusters and M87*, the first black hole ever directly imaged.",
    source: "NASA Hubble / EHT",
  },
  {
    key: "lmc",
    morphology: "irregular",
    morphologyLabel: "Irregular (SB(s)m)",
    name: "Large Magellanic Cloud",
    diameter: "~32,200 light-years",
    stars: "~20–30 Billion",
    distance: "~163,000 light-years",
    coreColor: "#9ee2ff",
    outerColor: "#f088c8",
    fact: "Disrupted by tidal gravity from the Milky Way and Small Magellanic Cloud, fueling the giant Tarantula Nebula starburst region.",
    source: "NASA / ESA Hubble",
  },
];

export type MissionSpec = {
  key: "chandrayaan3" | "adityaL1" | "voyager1";
  agency: string;
  name: string;
  launchDate: string;
  destination: string;
  distanceLabel: string;
  status: string;
  summary: string;
  highlight: string;
  source: string;
};

export const MISSIONS: MissionSpec[] = [
  {
    key: "chandrayaan3",
    agency: "ISRO",
    name: "Chandrayaan-3",
    launchDate: "14 July 2023 (LVM3-M4)",
    destination: "Lunar South Pole · Shiv Shakti Point",
    distanceLabel: "~384,400 km from Earth",
    status: "Historic Soft Landing (23 Aug 2023)",
    summary:
      "Made India the first nation to achieve a soft landing near the Moon's south polar region and deployed the Pragyan rover.",
    highlight:
      "Detected sulfur, aluminum, calcium, iron, titanium, and silicon in situ near the south pole using LIBS and APXS spectrometers.",
    source: "ISRO Official Mission Page",
  },
  {
    key: "adityaL1",
    agency: "ISRO",
    name: "Aditya-L1",
    launchDate: "2 September 2023 (PSLV-C57)",
    destination: "Sun–Earth L1 Halo Orbit",
    distanceLabel: "~1.5 Million km from Earth",
    status: "Active Solar Observatory",
    summary:
      "India's first space-based solar observatory, maintaining an uninterrupted view of the Sun from the L1 Lagrange point without eclipses.",
    highlight:
      "Carries 7 payloads (including VELC and SUIT) studying coronal heating, solar flares, and space-weather coronal mass ejections.",
    source: "ISRO Aditya-L1 Archive",
  },
  {
    key: "voyager1",
    agency: "NASA / JPL",
    name: "Voyager 1",
    launchDate: "5 September 1977 (Titan IIIE)",
    destination: "Interstellar Space (beyond Heliopause)",
    distanceLabel: ">165 AU (~24.7 Billion km)",
    status: "Active · Farthest Human Object",
    summary:
      "Completed historic flybys of Jupiter and Saturn before crossing the heliopause in August 2012 into interstellar space.",
    highlight:
      "Radio signals traveling at the speed of light take more than 22 hours each way to reach Voyager 1, which carries the Golden Record.",
    source: "NASA / JPL Voyager Mission Status",
  },
];

export const SCALE_OBJECTS = [
  {
    id: "earth",
    label: "Earth",
    diameterKm: 12_756,
    note: "Our rocky reference planet (1 Earth diameter)",
    color: "#4d9be6",
    source: "NASA",
  },
  {
    id: "jupiter",
    label: "Jupiter",
    diameterKm: 142_984,
    note: "~11.2× wider than Earth",
    color: "#dfb284",
    source: "NASA",
  },
  {
    id: "sun",
    label: "The Sun",
    diameterKm: 1_392_700,
    note: "~109× wider than Earth (~1.3 million Earths by volume)",
    color: "#ffd77d",
    source: "NASA",
  },
  {
    id: "sagA",
    label: "Sagittarius A* Horizon",
    diameterKm: 25_400_000,
    note: "~18× the Sun's diameter (Milky Way core shadow)",
    color: "#c08aff",
    source: "EHT / NASA",
  },
  {
    id: "ton618",
    label: "TON 618 Horizon",
    diameterKm: 390_000_000_000,
    note: "~30.5 Million× Earth diameter (>2,600 AU across!)",
    color: "#ff9d6c",
    source: "NASA NED",
  },
] as const;

export const INFO: Record<string, InfoEntry> = {
  mercury: {
    name: "Mercury",
    type: "Terrestrial Planet",
    source: "NASA Planetary Fact Sheet",
    stats: [
      ["Distance from Sun", "0.39 AU (57.9M km)"],
      ["Orbital Period", "87.97 Earth days"],
      ["Diameter", "4,879 km"],
      ["Surface Gravity", "0.38 g (3.7 m/s²)"],
      ["Moons", "0"],
      ["Mean Temp", "167°C"],
    ],
    fact: "Mercury completes an orbit faster than any other planet (~47.4 km/s) and experiences 600°C swings between daytime and nighttime.",
  },
  venus: {
    name: "Venus",
    type: "Terrestrial Planet",
    source: "NASA Planetary Fact Sheet",
    stats: [
      ["Distance from Sun", "0.72 AU (108.2M km)"],
      ["Orbital Period", "224.70 Earth days"],
      ["Diameter", "12,104 km"],
      ["Surface Gravity", "0.90 g (8.87 m/s²)"],
      ["Moons", "0"],
      ["Mean Temp", "464°C"],
    ],
    fact: "Venus spins backwards compared to most planets, and one sidereal rotation takes 243 Earth days — longer than its 225-day year.",
  },
  earth: {
    name: "Earth",
    type: "Terrestrial Planet",
    source: "NASA Planetary Fact Sheet",
    stats: [
      ["Distance from Sun", "1.00 AU (149.6M km)"],
      ["Orbital Period", "365.25 Earth days"],
      ["Diameter", "12,756 km"],
      ["Surface Gravity", "1.00 g (9.81 m/s²)"],
      ["Moons", "1 (The Moon)"],
      ["Mean Temp", "15°C"],
    ],
    fact: "Earth orbits the Sun at roughly 29.8 km/s inside the Sun's habitable zone, with liquid surface water stabilized by a nitrogen-oxygen atmosphere.",
  },
  mars: {
    name: "Mars",
    type: "Terrestrial Planet",
    source: "NASA Planetary Fact Sheet",
    stats: [
      ["Distance from Sun", "1.52 AU (228.0M km)"],
      ["Orbital Period", "686.98 Earth days"],
      ["Diameter", "6,792 km"],
      ["Surface Gravity", "0.38 g (3.71 m/s²)"],
      ["Moons", "2 (Phobos, Deimos)"],
      ["Mean Temp", "-65°C"],
    ],
    fact: "Mars hosts Olympus Mons (~21.9 km high) and Valles Marineris, a canyon system spanning more than 4,000 km.",
  },
  jupiter: {
    name: "Jupiter",
    type: "Gas Giant",
    source: "NASA Planetary Fact Sheet",
    stats: [
      ["Distance from Sun", "5.20 AU (778.5M km)"],
      ["Orbital Period", "11.86 Earth years"],
      ["Diameter", "142,984 km"],
      ["Gravity (1 bar)", "2.36 g (23.1 m/s²)"],
      ["Known Moons", "95 (incl. 4 Galilean)"],
      ["Temp (1 bar)", "-110°C"],
    ],
    fact: "Jupiter spins in under 10 hours — the shortest day in the Solar System — flattening its poles and driving globe-circling jet streams.",
  },
  saturn: {
    name: "Saturn",
    type: "Gas Giant",
    source: "NASA Planetary Fact Sheet",
    stats: [
      ["Distance from Sun", "9.57 AU (1.43B km)"],
      ["Orbital Period", "29.46 Earth years"],
      ["Diameter", "120,536 km"],
      ["Gravity (1 bar)", "0.92 g (9.0 m/s²)"],
      ["Known Moons", "146 (incl. Titan)"],
      ["Temp (1 bar)", "-140°C"],
    ],
    fact: "Saturn's main ring system spans over 280,000 km across yet averages only about 10 meters thick in many regions.",
  },
  uranus: {
    name: "Uranus",
    type: "Ice Giant",
    source: "NASA Solar System Exploration",
    stats: [
      ["Distance from Sun", "19.17 AU (2.87B km)"],
      ["Orbital Period", "84.01 Earth years"],
      ["Diameter", "51,118 km"],
      ["Gravity (1 bar)", "0.89 g (8.7 m/s²)"],
      ["Known Moons", "28"],
      ["Temp (1 bar)", "-195°C"],
    ],
    fact: "Uranus rolls around the Sun tipped by 97.8 degrees, causing extreme 42-year-long seasons of continuous sunlight and darkness at each pole.",
  },
  neptune: {
    name: "Neptune",
    type: "Ice Giant",
    source: "NASA Planetary Fact Sheet",
    stats: [
      ["Distance from Sun", "30.18 AU (4.51B km)"],
      ["Orbital Period", "164.79 Earth years"],
      ["Diameter", "49,528 km"],
      ["Gravity (1 bar)", "1.12 g (11.0 m/s²)"],
      ["Known Moons", "16 (incl. Triton)"],
      ["Temp (1 bar)", "-200°C"],
    ],
    fact: "Discovered via mathematical prediction in 1846 before being seen directly, Neptune unleashes supersonic winds above 2,000 km/h.",
  },
};

export type InfoKey = keyof typeof INFO;
