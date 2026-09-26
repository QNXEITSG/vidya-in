/* ==========================================================================
   VIDYA — SITE CONTENT  ·  single source of truth
   Edit this file to change branding, stats, every project, and the
   Vidya × Space program data (countdown, telemetry, mission log).
   ========================================================================== */

const SITE = {
  brand: "Vidya",
  lab: "Vidya Labs",
  tagline: "The house of crafted technology",
  description:
    "Vidya is the parent house of crafted technology — home to the Vidya Labs ecosystem (Gini AI, EchoFy, BioForge and beyond) and the Vidya × Space research program.",
  email: "anmolsrivastav93@gmail.com",
  founded: 2026,
  social: [
    { name: "GitHub", url: "https://github.com/Vidya-Inc" },
    { name: "Instagram", url: "https://www.instagram.com/Qnxeitsg" },
  ],
  stats: [
    { value: 5, suffix: "", label: "Creations in the ecosystem" },
    { value: 6, suffix: "", label: "Categories of innovation" },
    { value: 1, suffix: "", label: "Space program in research" },
    { value: 100, suffix: "%", label: "Crafted in-house" },
  ],
};

/* --------------------------------------------------------------------------
   Every project that appears on the website lives here.
   Fields:
     id        unique slug (also used for #anchors)
     name      display name
     category  used for the filter chips
     status    "Live" | "In Development" | "Coming Soon"
     accent    luminous accent for dark theme (hex)
     soft      dark tinted background for the icon tile (hex)
     icon      key of the SVG icon in main.js → ICONS
     tagline   short line shown on cards
     desc      long paragraph shown in the detail modal / spotlight
     points    bullet list for the modal / spotlight
     url       where "Launch" sends the visitor (empty = no launch button)
     featured  if true, powers the home-page spotlight
-------------------------------------------------------------------------- */

const PROJECTS = [
  {
    id: "gini",
    name: "Gini",
    category: "AI Assistant",
    status: "Live",
    accent: "#b18ae0",
    soft: "#1d1530",
    icon: "orbit",
    tagline: "Your intelligent AI companion for productivity and life.",
    desc: "Gini is Vidya Labs' flagship creation — an emotion-aware AI operating system built to feel less like a tool and more like a companion. One unified brain connects your conversations, devices and daily routines, adapting its tone and behaviour to how you feel in the moment.",
    points: [
      "Emotion engine that adapts responses to your mood",
      "One brain across home, hospital, vehicle and mobile",
      "Voice-first experience with live status states",
      "Modular FastAPI core, ready to scale",
    ],
    url: "../GINI-ORACLE-1/frontend/index.html",
    backend: "connected",
    featured: true,
  },
  {
    id: "echofy",
    backend: "pending",
    name: "EchoFy",
    category: "Voice Studio",
    status: "In Development",
    accent: "#e39bbd",
    soft: "#2a1420",
    icon: "wave",
    tagline: "Transform your voice, create with power.",
    desc: "EchoFy is a creative voice studio for recording, transforming and performing with your voice. From real-time effects to polished audio exports, EchoFy turns a simple microphone into a full production suite.",
    points: [
      "Real-time voice transformation effects",
      "Studio-style recording and layering",
      "One-click polish and export",
      "Made for creators, podcasters and musicians",
    ],
    url: "",
    featured: false,
  },
  {
    id: "bioforge",
    backend: "pending",
    name: "BioForge",
    category: "Bioinformatics",
    status: "In Development",
    accent: "#63c9a2",
    soft: "#10231c",
    icon: "dna",
    tagline: "Decode life. Discover the future.",
    desc: "BioForge brings bioinformatics to working biologists and students — an accessible workbench for exploring sequences, running analyses and visualising living data without writing a single line of code.",
    points: [
      "Sequence exploration and analysis workflows",
      "Clear visualisations of complex biological data",
      "Guided pipelines for common research tasks",
      "Built for classrooms and labs alike",
    ],
    url: "",
    featured: false,
  },
  {
    id: "codecraft",
    backend: "pending",
    name: "CodeCraft",
    category: "Dev Tools",
    status: "In Development",
    accent: "#8aabec",
    soft: "#131c2e",
    icon: "code",
    tagline: "Build. Debug. Deploy. All in one place.",
    desc: "CodeCraft is a unified developer workspace that bundles building, debugging and shipping into one calm, focused environment — so teams spend less time gluing tools together and more time crafting software.",
    points: [
      "Unified workspace for build, debug and deploy",
      "Project templates and instant scaffolding",
      "Integrated debugging with clear insights",
      "Crafted for solo developers and small teams",
    ],
    url: "",
    featured: false,
  },
  {
    id: "mindmap",
    backend: "pending",
    name: "MindMap",
    category: "Thought Organizer",
    status: "In Development",
    accent: "#e8ac74",
    soft: "#241a10",
    icon: "graph",
    tagline: "Organize thoughts. Visualize ideas.",
    desc: "MindMap is a thought organiser that turns scattered notes into living, connected maps. Capture an idea and MindMap helps you grow it — linking related thoughts, revealing patterns and keeping the big picture in view.",
    points: [
      "Infinite canvas for connected thinking",
      "Auto-linking of related ideas and notes",
      "Focus mode — one idea at a time",
      "Sync your maps across devices",
    ],
    url: "",
    featured: false,
  },
  {
    id: "creation-06",
    backend: "pending",
    name: "Coming Soon",
    category: "Future Creation",
    status: "Coming Soon",
    accent: "#c79bef",
    soft: "#1f1428",
    icon: "sparkle",
    tagline: "Something remarkable is being crafted.",
    desc: "The sixth creation is still behind the curtain. It extends the Vidya Labs ecosystem into a new territory — designed with the same obsession for craft, intelligence and human warmth.",
    points: [],
    url: "",
    featured: false,
    teaser: true,
  },
];

/* Fixed display order for cards */
const PROJECT_ORDER = ["gini", "echofy", "bioforge", "codecraft", "mindmap", "creation-06"];

/* Home page values — used on About too */
const VALUES = [
  {
    title: "Crafted, not churned",
    text: "Every creation is designed with intention — refined until it feels effortless, then released.",
    accent: "#b18ae0",
  },
  {
    title: "Human-centred AI",
    text: "Technology should adapt to people, not the other way around. Emotion and context come first.",
    accent: "#e39bbd",
  },
  {
    title: "One ecosystem",
    text: "Our creations share one design language and one vision, so each new launch makes the others better.",
    accent: "#63c9a2",
  },
  {
    title: "Privacy by default",
    text: "Your data belongs to you. Everything we build treats that as a starting point, not a feature.",
    accent: "#8aabec",
  },
];

/* About page — the house story timeline */
const TIMELINE = [
  {
    step: "01",
    title: "Genesis",
    text: "The first lines of code — and one conviction: software should feel crafted, not manufactured.",
  },
  {
    step: "02",
    title: "Gini comes alive",
    text: "The flagship of Vidya Labs: an emotion-aware AI operating system with a voice-first interface and a modular brain.",
  },
  {
    step: "03",
    title: "The ecosystem forms",
    text: "EchoFy, BioForge, CodeCraft and MindMap join the roadmap — six creations across six categories under Vidya.",
  },
  {
    step: "04",
    title: "What's next",
    text: "Creation 06 is already in the forge. The ecosystem keeps growing, one crafted release at a time.",
  },
  {
    step: "05",
    title: "The stars",
    text: "Vidya turns its eye upward — Vidya × Space begins as a research program, because the sky was never the limit.",
  },
];

/* ==========================================================================
   VIDYA × SPACE — program data
   ========================================================================== */

/* ==========================================================================
   VIDYA × SPACE — program data
   Rule No.1: nothing fake. The "live" band only shows numbers that are
   literally true about THIS page while you're on it.
   ========================================================================== */

/* Honest, page-local live counters (rendered by main.js → renderSpaceLive) */
const SPACE_LIVE = [
  { id: "time", label: "Time you've been here" },
  { id: "meteors", label: "Meteors crossed your sky" },
  { id: "stars", label: "Stars in your sky right now" },
  { id: "passes", label: "Satellite passes" },
];

/* One honest status line for the hero chip */
const SPACE_STATUS = "Research phase — nothing launched yet";

/* ==========================================================================
   VIDYA × SPACE — mission simulation + knowledge fragments
   All values are real-world approximate figures, labelled as such in the UI.
   ========================================================================== */

const PLANETS = [
  {
    id: "earth",
    name: "EARTH",
    distance: "0 km — you are here",
    delay: "No communication delay",
    environment: "Breathable atmosphere, liquid water, magnetic field shielding.",
    challenges: "The baseline every mission is measured against.",
    ai: "Ground-segment automation: scheduling downlinks, triaging satellite data.",
    objectives: "Serve as the reference point for every comparison on this page.",
  },
  {
    id: "mars",
    name: "MARS",
    distance: "≈ 54.6 – 401 million km from Earth (approximate, orbits shift)",
    delay: "One-way signal delay ≈ 3 – 22 minutes (approximate, distance-dependent)",
    environment: "Thin CO₂ atmosphere (~0.6% of Earth's pressure), dust storms, average temperature ≈ −63 °C (approximate).",
    challenges: "Dust settling on hardware, limited power, no real-time help from Earth.",
    ai: "Autonomous navigation around hazards, onboard triage of science data before transmission.",
    objectives: "Search for signs of past habitability, collect and cache samples.",
  },
  {
    id: "jupiter",
    name: "JUPITER",
    distance: "≈ 588 – 968 million km from Earth (approximate)",
    delay: "One-way signal delay ≈ 33 – 54 minutes (approximate)",
    environment: "Gas giant — no solid surface. Radiation belts far stronger than Earth's.",
    challenges: "Radiation-hardened electronics; probes cannot survive long in the atmosphere.",
    ai: "Autonomous targeting for atmospheric probes, real-time storm tracking in decaying bandwidth.",
    objectives: "Atmosphere composition, and the icy moons — especially Europa's subsurface ocean.",
  },
  {
    id: "saturn",
    name: "SATURN",
    distance: "≈ 1.2 – 1.7 billion km from Earth (approximate)",
    delay: "One-way signal delay ≈ 66 – 92 minutes (approximate)",
    environment: "Gas giant with a vast ring system; sunlight is ~1% of Earth's strength (approximate).",
    challenges: "Extreme distance, very low solar power, decades-long mission timelines.",
    ai: "Long stretches of autonomous orbit operations; independence for moon missions.",
    objectives: "Ring dynamics, Titan's methane cycle, Enceladus's water plumes.",
  },
];

const SPACE_KNOWLEDGE = [
  {
    q: "WHY IS SPACE COMMUNICATION SLOW?",
    a: "Radio signals travel at the speed of light — but space is enormous. Depending on orbital positions, a signal to Mars takes roughly 3–22 minutes one way (approximate). There is no real-time conversation with another planet: every instruction is a message left in advance.",
  },
  {
    q: "HOW DOES A MARS ROVER NAVIGATE?",
    a: "Autonomously. Operators send a general route; the rover builds its own safe path with onboard cameras, stopping when it detects hazards. It drives blind between periodic orbital map updates — a mix of ground planning and onboard judgement.",
  },
  {
    q: "CAN AI OPERATE WITHOUT EARTH?",
    a: "Yes — within strict limits. Spacecraft run small, conservative onboard models that can triage data, hold a safe state and make routine decisions. Big decisions still return to Earth, because power and radiation-hardened compute are scarce.",
  },
  {
    q: "HOW DO SPACECRAFT HANDLE FAILURES?",
    a: "Redundancy first: duplicate sensors, radios and computers. Then FDIR — fault detection, isolation and recovery — software that finds the fault, contains it and switches to a backup. When unsure, the spacecraft enters a safe mode and waits for ground.",
  },
  {
    q: "WHAT COULD AI SEARCH FOR ON ANOTHER WORLD?",
    a: "Patterns worth a second look: biosignatures, water ice, organic molecules, unusual minerals. Autonomy matters because a rover sees thousands of samples — AI helps decide which few are worth the energy to analyse.",
  },
];
