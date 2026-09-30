export type InfoEntry = {
  name: string;
  type: string;
  stats: [string, string][];
  fact: string;
};

export const INFO: Record<string, InfoEntry> = {
  mercury: { name: "Mercury", type: "Terrestrial Planet", stats: [["Distance from Sun", "57.9M km"], ["Diameter", "4,879 km"], ["Day Length", "59 Earth days"], ["Moons", "0"], ["Avg Temp", "167°C"]], fact: "Mercury has the most extreme temperature swings in the solar system — scorching by day, freezing by night, since it barely has an atmosphere to hold heat." },
  venus: { name: "Venus", type: "Terrestrial Planet", stats: [["Distance from Sun", "108.2M km"], ["Diameter", "12,104 km"], ["Day Length", "243 Earth days"], ["Moons", "0"], ["Avg Temp", "464°C"]], fact: "Venus spins backwards compared to most planets, and a single day there is longer than its entire year." },
  earth: { name: "Earth", type: "Terrestrial Planet", stats: [["Distance from Sun", "149.6M km"], ["Diameter", "12,742 km"], ["Day Length", "24 hours"], ["Moons", "1"], ["Avg Temp", "15°C"]], fact: "Earth is the only known planet with active plate tectonics, which plays a huge role in regulating climate over geological time." },
  mars: { name: "Mars", type: "Terrestrial Planet", stats: [["Distance from Sun", "227.9M km"], ["Diameter", "6,779 km"], ["Day Length", "24.6 hours"], ["Moons", "2"], ["Avg Temp", "-65°C"]], fact: "Mars hosts Olympus Mons, the largest volcano in the solar system — nearly three times the height of Mount Everest." },
  jupiter: { name: "Jupiter", type: "Gas Giant", stats: [["Distance from Sun", "778.5M km"], ["Diameter", "139,820 km"], ["Day Length", "9.9 hours"], ["Moons", "95"], ["Avg Temp", "-110°C"]], fact: "Jupiter's Great Red Spot is a storm larger than Earth that has been raging for at least 350 years." },
  saturn: { name: "Saturn", type: "Gas Giant", stats: [["Distance from Sun", "1.43B km"], ["Diameter", "116,460 km"], ["Day Length", "10.7 hours"], ["Moons", "146"], ["Avg Temp", "-140°C"]], fact: "Saturn's rings are made almost entirely of ice and rock, and are surprisingly thin — averaging only about 10 meters thick." },
  uranus: { name: "Uranus", type: "Ice Giant", stats: [["Distance from Sun", "2.87B km"], ["Diameter", "50,724 km"], ["Day Length", "17.2 hours"], ["Moons", "27"], ["Avg Temp", "-195°C"]], fact: "Uranus rotates on its side, with an axial tilt of 98 degrees — likely the result of a massive ancient collision." },
  neptune: { name: "Neptune", type: "Ice Giant", stats: [["Distance from Sun", "4.5B km"], ["Diameter", "49,244 km"], ["Day Length", "16.1 hours"], ["Moons", "16"], ["Avg Temp", "-200°C"]], fact: "Neptune has the strongest winds in the solar system, reaching speeds of up to 2,100 km/h." },
  sagA: { name: "Sagittarius A*", type: "Supermassive Black Hole", stats: [["Mass", "~4.3M Suns"], ["Distance", "26,000 light-years"], ["Location", "Center of the Milky Way"], ["Type", "Supermassive"]], fact: "Sagittarius A* sits at the very center of our galaxy, and stars have been observed whipping around it at incredible speeds, confirming its immense mass." },
  cygnusX1: { name: "Cygnus X-1", type: "Stellar-Mass Black Hole", stats: [["Mass", "~21 Suns"], ["Distance", "7,200 light-years"], ["Discovered", "1964"], ["Type", "Stellar-mass"]], fact: "Cygnus X-1 was one of the first objects widely accepted as a black hole, formed from the collapse of a massive star." },
  tonATM: { name: "TON 618", type: "Ultramassive Black Hole", stats: [["Mass", "~66 Billion Suns"], ["Distance", "10.4 billion light-years"], ["Type", "Ultramassive"]], fact: "TON 618 is one of the most massive black holes ever discovered, so large it challenges current models of how black holes grow." },
  milkyWay: { name: "Milky Way", type: "Barred Spiral Galaxy", stats: [["Diameter", "~105,700 light-years"], ["Stars", "100–400 Billion"], ["Age", "13.6 Billion years"], ["Type", "Barred Spiral"]], fact: "Our solar system takes about 230 million years to complete a single orbit around the galactic center." },
  andromeda: { name: "Andromeda", type: "Spiral Galaxy", stats: [["Diameter", "~220,000 light-years"], ["Stars", "~1 Trillion"], ["Distance", "2.5M light-years"], ["Type", "Spiral"]], fact: "Andromeda is on a slow collision course with the Milky Way — the two galaxies are expected to merge in about 4.5 billion years." },
  whirlpool: { name: "Whirlpool Galaxy", type: "Spiral Galaxy", stats: [["Diameter", "~76,000 light-years"], ["Distance", "23M light-years"], ["Type", "Grand-design Spiral"]], fact: "The Whirlpool Galaxy is famous for its strikingly well-defined spiral arms, made even more dramatic by a smaller companion galaxy tugging at it gravitationally." },
};

export type InfoKey = keyof typeof INFO;
