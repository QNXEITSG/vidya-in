"use client";

import { useEffect } from "react";
import Link from "next/link";

/**
 * VIDYA × SPACE — interactive cosmos explorer.
 * Fixed starfield, clickable solar system / black holes / galaxies, a
 * looping rocket launch, and an info-card overlay. Styles are scoped
 * under #cosmos-root; all canvas logic runs in one effect that fully
 * cleans up on unmount (strict-mode safe).
 */

const COSMOS_CSS = `
#cosmos-root, #cosmos-root *, #cosmos-root *::before, #cosmos-root *::after {
  margin: 0; padding: 0; box-sizing: border-box;
}
#cosmos-root {
  position: relative;
  min-height: 100vh;
  background: #050508;
  color: #e8eaf0;
  font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
}
#cosmos-root canvas { display: block; }

/* ---------- Starfield background (fixed, behind everything) ---------- */
#cosmos-root #starfield {
  position: fixed;
  top: 0; left: 0;
  width: 100%; height: 100%;
  z-index: 0;
}

#cosmos-root section {
  position: relative;
  z-index: 1;
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 20px;
}

/* ---------- Hero ---------- */
#cosmos-root #hero h1 {
  font-size: clamp(2.5rem, 8vw, 5.5rem);
  font-weight: 700;
  letter-spacing: 2px;
  text-align: center;
  background: linear-gradient(135deg, #ffffff 0%, #a8b8ff 40%, #ff9d6c 100%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  opacity: 0;
  animation: cosmos-fade-up 1.5s ease forwards 0.3s;
}
#cosmos-root #hero p {
  margin-top: 18px;
  font-size: clamp(1rem, 2vw, 1.3rem);
  color: #9aa3c0;
  text-align: center;
  max-width: 600px;
  opacity: 0;
  animation: cosmos-fade-up 1.5s ease forwards 0.8s;
}
#cosmos-root .scroll-hint {
  position: absolute;
  bottom: 40px;
  font-size: 0.85rem;
  color: #6b7394;
  opacity: 0;
  animation: cosmos-fade-up 1.5s ease forwards 1.4s, cosmos-bob 2.5s ease-in-out infinite 2s;
  letter-spacing: 3px;
  text-transform: uppercase;
}
@keyframes cosmos-fade-up {
  from { opacity: 0; transform: translateY(30px); }
  to { opacity: 1; transform: translateY(0); }
}
@keyframes cosmos-bob {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(8px); }
}

/* ---------- Section headers ---------- */
#cosmos-root .section-header {
  text-align: center;
  margin-bottom: 50px;
  opacity: 0;
  transform: translateY(40px);
  transition: opacity 1s ease, transform 1s ease;
}
#cosmos-root .section-header.visible { opacity: 1; transform: translateY(0); }
#cosmos-root .section-header h2 {
  font-size: clamp(2rem, 5vw, 3.2rem);
  font-weight: 700;
  letter-spacing: 1px;
}
#cosmos-root .section-header p {
  margin-top: 10px;
  color: #8089ab;
  font-size: 1rem;
  max-width: 500px;
}
#cosmos-root .accent-blue { color: #7dd3ff; }
#cosmos-root .accent-purple { color: #c08aff; }
#cosmos-root .accent-gold { color: #ffb37d; }

/* ---------- Canvas scenes ---------- */
#cosmos-root .scene-wrap {
  position: relative;
  width: 100%;
  max-width: 1100px;
  height: 600px;
  border-radius: 24px;
  overflow: hidden;
  background: radial-gradient(ellipse at center, rgba(20,22,40,0.4) 0%, rgba(5,5,8,0.2) 100%);
  border: 1px solid rgba(255,255,255,0.06);
  opacity: 0;
  transform: scale(0.96);
  transition: opacity 1.2s ease, transform 1.2s ease;
}
#cosmos-root .scene-wrap.visible { opacity: 1; transform: scale(1); }
#cosmos-root .scene-wrap canvas { width: 100%; height: 100%; cursor: pointer; }
#cosmos-root .scene-hint {
  position: absolute;
  bottom: 14px;
  left: 50%;
  transform: translateX(-50%);
  font-size: 0.75rem;
  color: #6b7394;
  letter-spacing: 1.5px;
  text-transform: uppercase;
  pointer-events: none;
}

/* ---------- Info card / modal ---------- */
#cosmos-root #infoOverlay {
  position: fixed;
  top: 0; left: 0; width: 100%; height: 100%;
  background: rgba(3,3,6,0.75);
  backdrop-filter: blur(6px);
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.4s ease;
}
#cosmos-root #infoOverlay.active { opacity: 1; pointer-events: all; }
#cosmos-root #infoCard {
  position: relative;
  background: linear-gradient(160deg, #12131f 0%, #0a0b14 100%);
  border: 1px solid rgba(255,255,255,0.1);
  border-radius: 20px;
  padding: 36px;
  max-width: 480px;
  width: 90%;
  max-height: 80vh;
  overflow-y: auto;
  transform: translateY(30px) scale(0.95);
  transition: transform 0.4s ease;
  box-shadow: 0 20px 60px rgba(0,0,0,0.6);
}
#cosmos-root #infoOverlay.active #infoCard { transform: translateY(0) scale(1); }
#cosmos-root #infoCard .close-btn {
  position: absolute;
  top: 18px; right: 22px;
  background: none; border: none;
  color: #8089ab;
  font-size: 1.5rem;
  cursor: pointer;
  line-height: 1;
}
#cosmos-root #infoCard .close-btn:hover { color: #fff; }
#cosmos-root #infoCard h3 {
  font-size: 1.8rem;
  margin-bottom: 6px;
  padding-right: 30px;
}
#cosmos-root #infoCard .type-tag {
  display: inline-block;
  font-size: 0.75rem;
  letter-spacing: 1px;
  text-transform: uppercase;
  color: #7dd3ff;
  background: rgba(125,211,255,0.1);
  padding: 4px 12px;
  border-radius: 20px;
  margin-bottom: 18px;
}
#cosmos-root #infoCard .stat-row {
  display: flex;
  justify-content: space-between;
  padding: 10px 0;
  border-bottom: 1px solid rgba(255,255,255,0.06);
  font-size: 0.9rem;
}
#cosmos-root #infoCard .stat-row span:first-child { color: #8089ab; }
#cosmos-root #infoCard .stat-row span:last-child { color: #e8eaf0; font-weight: 600; }
#cosmos-root #infoCard .fun-fact {
  margin-top: 18px;
  padding: 16px;
  background: rgba(255,255,255,0.04);
  border-radius: 12px;
  font-size: 0.9rem;
  line-height: 1.6;
  color: #c0c5dc;
  font-style: italic;
}

/* ---------- Rocket section ---------- */
#cosmos-root #rockets .scene-wrap { height: 500px; }

/* ---------- CTA ---------- */
#cosmos-root #cta h2 {
  font-size: clamp(2rem, 6vw, 3.5rem);
  text-align: center;
  background: linear-gradient(135deg, #ffffff, #a8b8ff);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  opacity: 0;
  transform: translateY(30px);
  transition: opacity 1s ease, transform 1s ease;
}
#cosmos-root #cta h2.visible { opacity: 1; transform: translateY(0); }
#cosmos-root #cta p {
  margin-top: 16px;
  color: #8089ab;
  text-align: center;
  opacity: 0;
  transform: translateY(30px);
  transition: opacity 1s ease 0.2s, transform 1s ease 0.2s;
}
#cosmos-root #cta p.visible { opacity: 1; transform: translateY(0); }
#cosmos-root footer {
  text-align: center;
  padding: 30px;
  color: #555c78;
  font-size: 0.8rem;
  position: relative;
  z-index: 1;
}
#cosmos-root .cosmos-link { color: #7dd3ff; text-decoration: none; }
#cosmos-root .cosmos-link:hover { color: #a8dfff; }
`;

const byId = (id: string) => document.getElementById(id);

export default function CosmosExplorer() {
  useEffect(() => {
    const root = byId("cosmos-root");
    const starCanvas = byId("starfield") as HTMLCanvasElement | null;
    const solarCanvas = byId("solarCanvas") as HTMLCanvasElement | null;
    const bhCanvas = byId("blackholeCanvas") as HTMLCanvasElement | null;
    const galCanvas = byId("galaxyCanvas") as HTMLCanvasElement | null;
    const rocketCanvas = byId("rocketCanvas") as HTMLCanvasElement | null;
    const overlay = byId("infoOverlay");
    const infoContent = byId("infoContent");
    const closeBtn = byId("infoClose");
    const rocketsSection = byId("rockets");
    if (
      !root ||
      !starCanvas ||
      !solarCanvas ||
      !bhCanvas ||
      !galCanvas ||
      !rocketCanvas ||
      !overlay ||
      !infoContent ||
      !closeBtn ||
      !rocketsSection
    )
      return;

    const sctx = starCanvas.getContext("2d");
    const solCtx = solarCanvas.getContext("2d");
    const bhCtx = bhCanvas.getContext("2d");
    const galCtx = galCanvas.getContext("2d");
    const rktCtx = rocketCanvas.getContext("2d");
    if (!sctx || !solCtx || !bhCtx || !galCtx || !rktCtx) return;

    // The page is always dark — override the themed body while mounted.
    const prevBg = document.body.style.background;
    const prevColor = document.body.style.color;
    document.body.style.background = "#050508";
    document.body.style.color = "#e8eaf0";

    // ============ Utility ============
    function resizeCanvasToDisplaySize(canvas: HTMLCanvasElement) {
      const rect = canvas.getBoundingClientRect();
      if (canvas.width !== rect.width || canvas.height !== rect.height) {
        canvas.width = rect.width;
        canvas.height = rect.height;
      }
    }

    // ============ Background Starfield ============
    let stars: {
      x: number;
      y: number;
      r: number;
      baseAlpha: number;
      twinkleSpeed: number;
      phase: number;
    }[] = [];
    function initStars() {
      starCanvas!.width = window.innerWidth;
      starCanvas!.height = window.innerHeight;
      stars = [];
      const count = Math.floor(
        (starCanvas!.width * starCanvas!.height) / 4000
      );
      for (let i = 0; i < count; i++) {
        stars.push({
          x: Math.random() * starCanvas!.width,
          y: Math.random() * starCanvas!.height,
          r: Math.random() * 1.4 + 0.3,
          baseAlpha: Math.random() * 0.6 + 0.2,
          twinkleSpeed: Math.random() * 0.02 + 0.005,
          phase: Math.random() * Math.PI * 2,
        });
      }
    }
    let mouseX = window.innerWidth / 2;
    let mouseY = window.innerHeight / 2;
    const onMouseMove = (e: MouseEvent) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
    };
    window.addEventListener("mousemove", onMouseMove);

    function drawStars(t: number) {
      sctx!.clearRect(0, 0, starCanvas!.width, starCanvas!.height);
      const parX = (mouseX - starCanvas!.width / 2) * 0.01;
      const parY = (mouseY - starCanvas!.height / 2) * 0.01;
      for (const s of stars) {
        const alpha = s.baseAlpha + Math.sin(t * s.twinkleSpeed + s.phase) * 0.25;
        sctx!.beginPath();
        sctx!.arc(s.x + parX, s.y + parY, s.r, 0, Math.PI * 2);
        sctx!.fillStyle = `rgba(255,255,255,${Math.max(0, alpha)})`;
        sctx!.fill();
      }
    }
    initStars();
    window.addEventListener("resize", initStars);

    // ============ Scroll reveal ============
    const revealEls = root.querySelectorAll(
      ".section-header, .scene-wrap, #cta h2, #cta p"
    );
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) entry.target.classList.add("visible");
        });
      },
      { threshold: 0.2 }
    );
    revealEls.forEach((el) => revealObserver.observe(el));

    // ============ Info Card Data ============
    const infoData: Record<
      string,
      { name: string; type: string; stats: string[][]; fact: string }
    > = {
      mercury: { name: "Mercury", type: "Terrestrial Planet", stats: [["Distance from Sun","57.9M km"],["Diameter","4,879 km"],["Day Length","59 Earth days"],["Moons","0"],["Avg Temp","167°C"]], fact: "Mercury has the most extreme temperature swings in the solar system — scorching by day, freezing by night, since it barely has an atmosphere to hold heat." },
      venus: { name: "Venus", type: "Terrestrial Planet", stats: [["Distance from Sun","108.2M km"],["Diameter","12,104 km"],["Day Length","243 Earth days"],["Moons","0"],["Avg Temp","464°C"]], fact: "Venus spins backwards compared to most planets, and a single day there is longer than its entire year." },
      earth: { name: "Earth", type: "Terrestrial Planet", stats: [["Distance from Sun","149.6M km"],["Diameter","12,742 km"],["Day Length","24 hours"],["Moons","1"],["Avg Temp","15°C"]], fact: "Earth is the only known planet with active plate tectonics, which plays a huge role in regulating climate over geological time." },
      mars: { name: "Mars", type: "Terrestrial Planet", stats: [["Distance from Sun","227.9M km"],["Diameter","6,779 km"],["Day Length","24.6 hours"],["Moons","2"],["Avg Temp","-65°C"]], fact: "Mars hosts Olympus Mons, the largest volcano in the solar system — nearly three times the height of Mount Everest." },
      jupiter: { name: "Jupiter", type: "Gas Giant", stats: [["Distance from Sun","778.5M km"],["Diameter","139,820 km"],["Day Length","9.9 hours"],["Moons","95"],["Avg Temp","-110°C"]], fact: "Jupiter's Great Red Spot is a storm larger than Earth that has been raging for at least 350 years." },
      saturn: { name: "Saturn", type: "Gas Giant", stats: [["Distance from Sun","1.43B km"],["Diameter","116,460 km"],["Day Length","10.7 hours"],["Moons","146"],["Avg Temp","-140°C"]], fact: "Saturn's rings are made almost entirely of ice and rock, and are surprisingly thin — averaging only about 10 meters thick." },
      uranus: { name: "Uranus", type: "Ice Giant", stats: [["Distance from Sun","2.87B km"],["Diameter","50,724 km"],["Day Length","17.2 hours"],["Moons","27"],["Avg Temp","-195°C"]], fact: "Uranus rotates on its side, with an axial tilt of 98 degrees — likely the result of a massive ancient collision." },
      neptune: { name: "Neptune", type: "Ice Giant", stats: [["Distance from Sun","4.5B km"],["Diameter","49,244 km"],["Day Length","16.1 hours"],["Moons","16"],["Avg Temp","-200°C"]], fact: "Neptune has the strongest winds in the solar system, reaching speeds of up to 2,100 km/h." },
      sagA: { name: "Sagittarius A*", type: "Supermassive Black Hole", stats: [["Mass","~4.3M Suns"],["Distance","26,000 light-years"],["Location","Center of the Milky Way"],["Type","Supermassive"]], fact: "Sagittarius A* sits at the very center of our galaxy, and stars have been observed whipping around it at incredible speeds, confirming its immense mass." },
      cygnusX1: { name: "Cygnus X-1", type: "Stellar-Mass Black Hole", stats: [["Mass","~21 Suns"],["Distance","7,200 light-years"],["Discovered","1964"],["Type","Stellar-mass"]], fact: "Cygnus X-1 was one of the first objects widely accepted as a black hole, formed from the collapse of a massive star." },
      tonATM: { name: "TON 618", type: "Ultramassive Black Hole", stats: [["Mass","~66 Billion Suns"],["Distance","10.4 billion light-years"],["Type","Ultramassive"]], fact: "TON 618 is one of the most massive black holes ever discovered, so large it challenges current models of how black holes grow." },
      milkyWay: { name: "Milky Way", type: "Barred Spiral Galaxy", stats: [["Diameter","~105,700 light-years"],["Stars","100–400 Billion"],["Age","13.6 Billion years"],["Type","Barred Spiral"]], fact: "Our solar system takes about 230 million years to complete a single orbit around the galactic center." },
      andromeda: { name: "Andromeda", type: "Spiral Galaxy", stats: [["Diameter","~220,000 light-years"],["Stars","~1 Trillion"],["Distance","2.5M light-years"],["Type","Spiral"]], fact: "Andromeda is on a slow collision course with the Milky Way — the two galaxies are expected to merge in about 4.5 billion years." },
      whirlpool: { name: "Whirlpool Galaxy", type: "Spiral Galaxy", stats: [["Diameter","~76,000 light-years"],["Distance","23M light-years"],["Type","Grand-design Spiral"]], fact: "The Whirlpool Galaxy is famous for its strikingly well-defined spiral arms, made even more dramatic by a smaller companion galaxy tugging at it gravitationally." },
    };

    function showInfo(key: string) {
      const d = infoData[key];
      if (!d) return;
      infoContent!.innerHTML = `
        <h3>${d.name}</h3>
        <div class="type-tag">${d.type}</div>
        ${d.stats
          .map(
            (s) =>
              `<div class="stat-row"><span>${s[0]}</span><span>${s[1]}</span></div>`
          )
          .join("")}
        <div class="fun-fact">✦ ${d.fact}</div>
      `;
      overlay!.classList.add("active");
    }
    function closeInfo() {
      overlay!.classList.remove("active");
    }
    const onOverlayClick = (e: MouseEvent) => {
      if ((e.target as HTMLElement).id === "infoOverlay") closeInfo();
    };
    overlay.addEventListener("click", onOverlayClick);
    closeBtn.addEventListener("click", closeInfo);

    // ============ SOLAR SYSTEM SCENE ============
    // _screen* cache each body's on-screen position for hover/click hit tests
    type Body = {
      key: string;
      _screenX: number;
      _screenY: number;
      _screenR: number;
    };
    const planets: (Body & {
      color: string;
      radius: number;
      orbit: number;
      speed: number;
      angle: number;
      ring?: boolean;
    })[] = [
      { key: "mercury", color: "#b5a394", radius: 5, orbit: 50, speed: 0.012, angle: Math.random() * 7, _screenX: 0, _screenY: 0, _screenR: 0 },
      { key: "venus", color: "#e8c897", radius: 7, orbit: 75, speed: 0.009, angle: Math.random() * 7, _screenX: 0, _screenY: 0, _screenR: 0 },
      { key: "earth", color: "#5da9e8", radius: 7.5, orbit: 102, speed: 0.0075, angle: Math.random() * 7, _screenX: 0, _screenY: 0, _screenR: 0 },
      { key: "mars", color: "#d96b4a", radius: 6, orbit: 128, speed: 0.006, angle: Math.random() * 7, _screenX: 0, _screenY: 0, _screenR: 0 },
      { key: "jupiter", color: "#e0b88f", radius: 16, orbit: 175, speed: 0.0032, angle: Math.random() * 7, _screenX: 0, _screenY: 0, _screenR: 0 },
      { key: "saturn", color: "#e8d4a0", radius: 13, orbit: 220, speed: 0.0024, angle: Math.random() * 7, ring: true, _screenX: 0, _screenY: 0, _screenR: 0 },
      { key: "uranus", color: "#9fdce0", radius: 10, orbit: 258, speed: 0.0018, angle: Math.random() * 7, _screenX: 0, _screenY: 0, _screenR: 0 },
      { key: "neptune", color: "#5e7ce8", radius: 10, orbit: 290, speed: 0.0014, angle: Math.random() * 7, _screenX: 0, _screenY: 0, _screenR: 0 },
    ];
    let solarHover: string | null = null;
    function drawSolar(t: number) {
      resizeCanvasToDisplaySize(solarCanvas!);
      const cx = solarCanvas!.width / 2;
      const cy = solarCanvas!.height / 2;
      solCtx!.clearRect(0, 0, solarCanvas!.width, solarCanvas!.height);

      // scale orbit to fit canvas
      const scale = Math.min(solarCanvas!.width, solarCanvas!.height) / 620;

      // sun
      const sunR = 22 * scale;
      const grad = solCtx!.createRadialGradient(cx, cy, 0, cx, cy, sunR * 2.2);
      grad.addColorStop(0, "rgba(255,220,140,1)");
      grad.addColorStop(0.5, "rgba(255,160,80,0.5)");
      grad.addColorStop(1, "rgba(255,160,80,0)");
      solCtx!.beginPath();
      solCtx!.arc(cx, cy, sunR * 2.2, 0, Math.PI * 2);
      solCtx!.fillStyle = grad;
      solCtx!.fill();
      solCtx!.beginPath();
      solCtx!.arc(cx, cy, sunR, 0, Math.PI * 2);
      solCtx!.fillStyle = "#ffd98a";
      solCtx!.fill();

      planets.forEach((p) => {
        p.angle += p.speed;
        const orbitR = p.orbit * scale;
        const x = cx + Math.cos(p.angle) * orbitR;
        const y = cy + Math.sin(p.angle) * orbitR * 0.55; // slight ellipse for perspective

        // orbit path
        solCtx!.beginPath();
        solCtx!.ellipse(cx, cy, orbitR, orbitR * 0.55, 0, 0, Math.PI * 2);
        solCtx!.strokeStyle = "rgba(255,255,255,0.06)";
        solCtx!.lineWidth = 1;
        solCtx!.stroke();

        const r = p.radius * scale * (solarHover === p.key ? 1.3 : 1);

        if (p.ring) {
          solCtx!.save();
          solCtx!.translate(x, y);
          solCtx!.rotate(-0.3);
          solCtx!.beginPath();
          solCtx!.ellipse(0, 0, r * 2.1, r * 0.7, 0, 0, Math.PI * 2);
          solCtx!.strokeStyle = "rgba(232,212,160,0.6)";
          solCtx!.lineWidth = 2 * scale;
          solCtx!.stroke();
          solCtx!.restore();
        }

        solCtx!.beginPath();
        solCtx!.arc(x, y, r, 0, Math.PI * 2);
        solCtx!.fillStyle = p.color;
        solCtx!.fill();
        if (solarHover === p.key) {
          solCtx!.beginPath();
          solCtx!.arc(x, y, r + 6, 0, Math.PI * 2);
          solCtx!.strokeStyle = "rgba(255,255,255,0.5)";
          solCtx!.lineWidth = 1.5;
          solCtx!.stroke();
        }

        p._screenX = x;
        p._screenY = y;
        p._screenR = r;
      });
    }
    function getHoveredPlanet(mx: number, my: number) {
      for (const p of planets) {
        const dx = mx - p._screenX;
        const dy = my - p._screenY;
        if (Math.sqrt(dx * dx + dy * dy) <= p._screenR + 8) return p.key;
      }
      return null;
    }
    const solarMove = (e: MouseEvent) => {
      const rect = solarCanvas!.getBoundingClientRect();
      solarHover = getHoveredPlanet(e.clientX - rect.left, e.clientY - rect.top);
      solarCanvas!.style.cursor = solarHover ? "pointer" : "default";
    };
    const solarClick = (e: MouseEvent) => {
      const rect = solarCanvas!.getBoundingClientRect();
      const key = getHoveredPlanet(e.clientX - rect.left, e.clientY - rect.top);
      if (key) showInfo(key);
    };
    solarCanvas.addEventListener("mousemove", solarMove);
    solarCanvas.addEventListener("click", solarClick);

    // ============ BLACK HOLE SCENE ============
    const blackholes: (Body & {
      xRatio: number;
      yRatio: number;
      r: number;
      diskColor: string;
    })[] = [
      { key: "sagA", xRatio: 0.22, yRatio: 0.5, r: 28, diskColor: "#c08aff", _screenX: 0, _screenY: 0, _screenR: 0 },
      { key: "cygnusX1", xRatio: 0.52, yRatio: 0.35, r: 18, diskColor: "#7dd3ff", _screenX: 0, _screenY: 0, _screenR: 0 },
      { key: "tonATM", xRatio: 0.78, yRatio: 0.62, r: 40, diskColor: "#ff9d6c", _screenX: 0, _screenY: 0, _screenR: 0 },
    ];
    let bhHover: string | null = null;
    function drawBlackholes(t: number) {
      resizeCanvasToDisplaySize(bhCanvas!);
      bhCtx!.clearRect(0, 0, bhCanvas!.width, bhCanvas!.height);

      // faint distant stars for context
      bhCtx!.fillStyle = "rgba(255,255,255,0.5)";
      for (let i = 0; i < 40; i++) {
        const sx = (i * 137) % bhCanvas!.width;
        const sy = (i * 89) % bhCanvas!.height;
        bhCtx!.fillRect(sx, sy, 1, 1);
      }

      blackholes.forEach((b) => {
        const x = b.xRatio * bhCanvas!.width;
        const y = b.yRatio * bhCanvas!.height;
        const isHover = bhHover === b.key;
        const r = b.r * (isHover ? 1.15 : 1);

        // accretion disk (rotating gradient ring)
        const diskR = r * 2.6;
        for (let i = 0; i < 3; i++) {
          const rot = t * 0.0008 * (i + 1) * (i % 2 === 0 ? 1 : -1);
          bhCtx!.save();
          bhCtx!.translate(x, y);
          bhCtx!.rotate(rot);
          bhCtx!.beginPath();
          bhCtx!.ellipse(0, 0, diskR - i * 6, (diskR - i * 6) * 0.32, 0, 0, Math.PI * 2);
          bhCtx!.strokeStyle = b.diskColor + (i === 0 ? "cc" : i === 1 ? "88" : "44");
          bhCtx!.lineWidth = 3;
          bhCtx!.stroke();
          bhCtx!.restore();
        }

        // gravitational glow
        const glow = bhCtx!.createRadialGradient(x, y, r * 0.8, x, y, r * 3);
        glow.addColorStop(0, "rgba(0,0,0,1)");
        glow.addColorStop(0.4, "rgba(0,0,0,0.9)");
        glow.addColorStop(1, b.diskColor + "00");
        bhCtx!.beginPath();
        bhCtx!.arc(x, y, r * 3, 0, Math.PI * 2);
        bhCtx!.fillStyle = glow;
        bhCtx!.fill();

        // event horizon (pure black core)
        bhCtx!.beginPath();
        bhCtx!.arc(x, y, r, 0, Math.PI * 2);
        bhCtx!.fillStyle = "#000";
        bhCtx!.fill();

        if (isHover) {
          bhCtx!.beginPath();
          bhCtx!.arc(x, y, r + 14, 0, Math.PI * 2);
          bhCtx!.strokeStyle = "rgba(255,255,255,0.4)";
          bhCtx!.lineWidth = 1.5;
          bhCtx!.stroke();
        }

        b._screenX = x;
        b._screenY = y;
        b._screenR = r * 2.6;
      });
    }
    function getHoveredBH(mx: number, my: number) {
      for (const b of blackholes) {
        const dx = mx - b._screenX;
        const dy = my - b._screenY;
        if (Math.sqrt(dx * dx + dy * dy) <= b._screenR) return b.key;
      }
      return null;
    }
    const bhMove = (e: MouseEvent) => {
      const rect = bhCanvas!.getBoundingClientRect();
      bhHover = getHoveredBH(e.clientX - rect.left, e.clientY - rect.top);
      bhCanvas!.style.cursor = bhHover ? "pointer" : "default";
    };
    const bhClick = (e: MouseEvent) => {
      const rect = bhCanvas!.getBoundingClientRect();
      const key = getHoveredBH(e.clientX - rect.left, e.clientY - rect.top);
      if (key) showInfo(key);
    };
    bhCanvas.addEventListener("mousemove", bhMove);
    bhCanvas.addEventListener("click", bhClick);

    // ============ GALAXY SCENE ============
    const galaxies: (Body & {
      xRatio: number;
      yRatio: number;
      r: number;
      color: string;
      rotSpeed: number;
      arms: number;
    })[] = [
      { key: "milkyWay", xRatio: 0.25, yRatio: 0.5, r: 90, color: "#7dd3ff", rotSpeed: 0.0003, arms: 4, _screenX: 0, _screenY: 0, _screenR: 0 },
      { key: "andromeda", xRatio: 0.62, yRatio: 0.32, r: 110, color: "#c08aff", rotSpeed: 0.00022, arms: 2, _screenX: 0, _screenY: 0, _screenR: 0 },
      { key: "whirlpool", xRatio: 0.78, yRatio: 0.68, r: 65, color: "#ffb37d", rotSpeed: 0.00038, arms: 3, _screenX: 0, _screenY: 0, _screenR: 0 },
    ];
    let galHover: string | null = null;
    function drawGalaxy(
      ctx: CanvasRenderingContext2D,
      cx: number,
      cy: number,
      r: number,
      color: string,
      rot: number,
      arms: number,
      hover: boolean
    ) {
      const scale = hover ? 1.1 : 1;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot);
      // core glow
      const coreGlow = ctx.createRadialGradient(0, 0, 0, 0, 0, r * scale);
      coreGlow.addColorStop(0, color + "cc");
      coreGlow.addColorStop(0.15, color + "55");
      coreGlow.addColorStop(1, color + "00");
      ctx.beginPath();
      ctx.arc(0, 0, r * scale, 0, Math.PI * 2);
      ctx.fillStyle = coreGlow;
      ctx.fill();

      // spiral arms as particle dots
      for (let arm = 0; arm < arms; arm++) {
        const armOffset = ((Math.PI * 2) / arms) * arm;
        for (let i = 0; i < 70; i++) {
          const tt = i / 70;
          const ang = armOffset + tt * Math.PI * 2.2;
          const rad = tt * r * scale;
          const px = Math.cos(ang) * rad;
          const py = Math.sin(ang) * rad * 0.55;
          const alpha = (1 - tt) * 0.8 + 0.1;
          ctx.beginPath();
          ctx.arc(px, py, 1.6 * scale, 0, Math.PI * 2);
          ctx.fillStyle =
            color + Math.floor(alpha * 255).toString(16).padStart(2, "0");
          ctx.fill();
        }
      }
      // bright core
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.12 * scale, 0, Math.PI * 2);
      ctx.fillStyle = "#fff";
      ctx.fill();
      ctx.restore();
    }
    function drawGalaxies(t: number) {
      resizeCanvasToDisplaySize(galCanvas!);
      galCtx!.clearRect(0, 0, galCanvas!.width, galCanvas!.height);
      const scaleFactor = Math.min(galCanvas!.width, galCanvas!.height) / 600;

      galaxies.forEach((g) => {
        const x = g.xRatio * galCanvas!.width;
        const y = g.yRatio * galCanvas!.height;
        const r = g.r * scaleFactor;
        const isHover = galHover === g.key;
        drawGalaxy(galCtx!, x, y, r, g.color, t * g.rotSpeed, g.arms, isHover);
        g._screenX = x;
        g._screenY = y;
        g._screenR = r;
      });
    }
    function getHoveredGalaxy(mx: number, my: number) {
      for (const g of galaxies) {
        const dx = mx - g._screenX;
        const dy = my - g._screenY;
        if (Math.sqrt(dx * dx + dy * dy) <= g._screenR) return g.key;
      }
      return null;
    }
    const galMove = (e: MouseEvent) => {
      const rect = galCanvas!.getBoundingClientRect();
      galHover = getHoveredGalaxy(e.clientX - rect.left, e.clientY - rect.top);
      galCanvas!.style.cursor = galHover ? "pointer" : "default";
    };
    const galClick = (e: MouseEvent) => {
      const rect = galCanvas!.getBoundingClientRect();
      const key = getHoveredGalaxy(e.clientX - rect.left, e.clientY - rect.top);
      if (key) showInfo(key);
    };
    galCanvas.addEventListener("mousemove", galMove);
    galCanvas.addEventListener("click", galClick);

    // ============ ROCKET SCENE ============
    let rocketStars: { x: number; y: number; r: number }[] = [];
    function initRocketStars() {
      rocketStars = [];
      for (let i = 0; i < 80; i++) {
        rocketStars.push({
          x: Math.random(),
          y: Math.random(),
          r: Math.random() * 1.2 + 0.3,
        });
      }
    }
    initRocketStars();
    let rocketObserverTriggered = false;
    const rocketObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) rocketObserverTriggered = true;
        });
      },
      { threshold: 0.3 }
    );
    rocketObserver.observe(rocketsSection);

    function drawRocket(t: number) {
      resizeCanvasToDisplaySize(rocketCanvas!);
      rktCtx!.clearRect(0, 0, rocketCanvas!.width, rocketCanvas!.height);
      const w = rocketCanvas!.width;
      const h = rocketCanvas!.height;

      // stars
      rktCtx!.fillStyle = "rgba(255,255,255,0.6)";
      rocketStars.forEach((s) => {
        rktCtx!.beginPath();
        rktCtx!.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        rktCtx!.fill();
      });

      if (!rocketObserverTriggered) return;

      // looping launch animation: rocket rises then resets
      const cycle = 6000; // ms
      const progress = (t % cycle) / cycle; // 0 to 1
      const startY = h * 0.85;
      const endY = -60;
      const easedProgress = progress * progress; // ease-in for accelerating launch
      const rocketY = startY + (endY - startY) * easedProgress;
      const rocketX = w * 0.5;

      // exhaust flame/trail
      if (progress > 0.02) {
        const trailLen = Math.min(120, easedProgress * 400);
        const grad = rktCtx!.createLinearGradient(
          rocketX,
          rocketY + 20,
          rocketX,
          rocketY + 20 + trailLen
        );
        grad.addColorStop(0, "rgba(255,180,100,0.9)");
        grad.addColorStop(1, "rgba(255,180,100,0)");
        rktCtx!.beginPath();
        rktCtx!.moveTo(rocketX - 6, rocketY + 18);
        rktCtx!.lineTo(rocketX + 6, rocketY + 18);
        rktCtx!.lineTo(rocketX, rocketY + 18 + trailLen);
        rktCtx!.closePath();
        rktCtx!.fillStyle = grad;
        rktCtx!.fill();
      }

      // rocket body
      rktCtx!.save();
      rktCtx!.translate(rocketX, rocketY);
      // nose cone
      rktCtx!.beginPath();
      rktCtx!.moveTo(0, -22);
      rktCtx!.lineTo(8, 0);
      rktCtx!.lineTo(-8, 0);
      rktCtx!.closePath();
      rktCtx!.fillStyle = "#ff9d6c";
      rktCtx!.fill();
      // body
      rktCtx!.fillStyle = "#e8eaf0";
      rktCtx!.fillRect(-8, 0, 16, 24);
      // fins
      rktCtx!.beginPath();
      rktCtx!.moveTo(-8, 24);
      rktCtx!.lineTo(-16, 32);
      rktCtx!.lineTo(-8, 16);
      rktCtx!.closePath();
      rktCtx!.fillStyle = "#7dd3ff";
      rktCtx!.fill();
      rktCtx!.beginPath();
      rktCtx!.moveTo(8, 24);
      rktCtx!.lineTo(16, 32);
      rktCtx!.lineTo(8, 16);
      rktCtx!.closePath();
      rktCtx!.fill();
      rktCtx!.restore();
    }

    // ============ Main Animation Loop ============
    let raf = 0;
    function animate(t: number) {
      drawStars(t);
      drawSolar(t);
      drawBlackholes(t);
      drawGalaxies(t);
      drawRocket(t);
      raf = requestAnimationFrame(animate);
    }
    raf = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(raf);
      revealObserver.disconnect();
      rocketObserver.disconnect();
      window.removeEventListener("resize", initStars);
      window.removeEventListener("mousemove", onMouseMove);
      solarCanvas.removeEventListener("mousemove", solarMove);
      solarCanvas.removeEventListener("click", solarClick);
      bhCanvas.removeEventListener("mousemove", bhMove);
      bhCanvas.removeEventListener("click", bhClick);
      galCanvas.removeEventListener("mousemove", galMove);
      galCanvas.removeEventListener("click", galClick);
      overlay.removeEventListener("click", onOverlayClick);
      closeBtn.removeEventListener("click", closeInfo);
      document.body.style.background = prevBg;
      document.body.style.color = prevColor;
    };
  }, []);

  return (
    <div id="cosmos-root">
      <style dangerouslySetInnerHTML={{ __html: COSMOS_CSS }} />

      <canvas id="starfield" />

      <section id="hero">
        <h1>EXPLORE THE COSMOS</h1>
        <p>
          A journey through planets, black holes, and galaxies — click
          anything that moves.
        </p>
        <div className="scroll-hint">↓ scroll to begin ↓</div>
      </section>

      <section id="solar">
        <div className="section-header">
          <h2>
            The <span className="accent-blue">Solar System</span>
          </h2>
          <p>Each planet orbits independently — click one to learn more.</p>
        </div>
        <div className="scene-wrap">
          <canvas id="solarCanvas" />
          <div className="scene-hint">click a planet</div>
        </div>
      </section>

      <section id="blackholes">
        <div className="section-header">
          <h2>
            Black <span className="accent-purple">Holes</span>
          </h2>
          <p>Where gravity bends light itself. Click to explore each one.</p>
        </div>
        <div className="scene-wrap">
          <canvas id="blackholeCanvas" />
          <div className="scene-hint">click a black hole</div>
        </div>
      </section>

      <section id="galaxies">
        <div className="section-header">
          <h2>
            <span className="accent-gold">Galaxies</span> Beyond
          </h2>
          <p>Spiral arms drifting through deep time and space.</p>
        </div>
        <div className="scene-wrap">
          <canvas id="galaxyCanvas" />
          <div className="scene-hint">click a galaxy</div>
        </div>
      </section>

      <section id="rockets">
        <div className="section-header">
          <h2>
            Reaching <span className="accent-blue">Beyond</span>
          </h2>
          <p>Humanity&apos;s machines, leaving the only home we&apos;ve known.</p>
        </div>
        <div className="scene-wrap">
          <canvas id="rocketCanvas" />
        </div>
      </section>

      <section id="cta">
        <h2>
          The Universe is Vast.
          <br />
          Go Explore It.
        </h2>
        <p>This is just a glimpse — the real cosmos is infinitely larger.</p>
      </section>

      <footer>
        built with curiosity, for the stars ✦ ·{" "}
        <Link href="/space" className="cosmos-link">
          VIDYA project worlds
        </Link>
      </footer>

      <div id="infoOverlay">
        <div id="infoCard">
          <button className="close-btn" id="infoClose" aria-label="Close">
            ✕
          </button>
          <div id="infoContent" />
        </div>
      </div>
    </div>
  );
}
