export type CosmicQuizQuestion = {
  id: string;
  question: string;
  options: string[];
  answerIdx: number;
  explanation: string;
};

export const COSMIC_QUIZ: CosmicQuizQuestion[] = [
  {
    id: "q1",
    question: "Which planet has a day (sidereal rotation) longer than its year?",
    options: ["Mercury", "Venus", "Mars", "Neptune"],
    answerIdx: 1,
    explanation:
      "Per NASA Planetary Fact Sheet, Venus rotates once every ~243 Earth days backwards while orbiting the Sun every ~224.7 Earth days.",
  },
  {
    id: "q2",
    question: "What happens to a distant observer's view of a probe falling toward an event horizon?",
    options: [
      "Its clock appears to speed up rapidly",
      "Its clock slows asymptotically and light redshifts",
      "Gravity cancels to zero right outside the horizon",
      "Tidal forces vanish for stellar black holes",
    ],
    answerIdx: 1,
    explanation:
      "Gravitational time dilation slows proper time relative to distant observers (sqrt(1 - r_s/r)), while radial tidal stretching (spaghettification) grows dramatically.",
  },
  {
    id: "q3",
    question: "Where does ISRO's Aditya-L1 solar observatory maintain its halo orbit?",
    options: [
      "Low Earth Orbit (~400 km)",
      "Lunar South Pole",
      "Sun–Earth L1 point (~1.5 million km away)",
      "Geostationary orbit above Bengaluru",
    ],
    answerIdx: 2,
    explanation:
      "Aditya-L1 orbits around the Sun–Earth L1 Lagrange point (~1.5M km from Earth), giving it a continuous unobstructed view of the Sun.",
  },
  {
    id: "q4",
    question: "Which spacecraft crossed the heliopause in 2012 and is farthest from Earth?",
    options: ["Voyager 1", "Chandrayaan-3", "Aditya-L1", "Hubble"],
    answerIdx: 0,
    explanation:
      "Launched in 1977 by NASA/JPL, Voyager 1 is more than 165 AU from Earth inside the interstellar medium.",
  },
  {
    id: "q5",
    question: "Which galaxy morphology best describes Messier 87 (M87)?",
    options: [
      "Barred Spiral Galaxy",
      "Giant Elliptical Galaxy",
      "Tidal Irregular Dwarf",
      "Protoplanetary Ring",
    ],
    answerIdx: 1,
    explanation:
      "M87 is a supergiant elliptical galaxy (E0p) in the Virgo Cluster home to M87*, the first black hole ever directly imaged.",
  },
];
