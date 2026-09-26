/* ==========================================================================
   VIDYA × SPACE — page behaviour (monochrome, cinematic, honest)
   Starfield · cinematic intro · mission simulation · knowledge fragments
   ========================================================================== */

(function () {
  "use strict";

  const $  = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* live counters shared with the intro (all literally true) */
  const live = { meteors: 0, passes: 0 };

  /* ── starfield ───────────────────────────────────────────── */

  function initStarfield() {
    const canvas = $("#starCanvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let stars = [], w = 0, h = 0;

    function resize() {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = w + "px";
      canvas.style.height = h + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = w < 760 ? 90 : 190;
      stars = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: Math.random() * 1.3 + 0.3,
        p: Math.random() * Math.PI * 2,
        s: 0.4 + Math.random() * 1.2,
        drift: 0.012 + Math.random() * 0.04,
      }));
      live.stars = count;
    }

    function frame() {
      ctx.clearRect(0, 0, w, h);
      for (const s of stars) {
        s.p += 0.02 * s.s;
        s.x += s.drift;
        if (s.x > w + 2) s.x = -2;
        const a = 0.25 + 0.6 * (0.5 + 0.5 * Math.sin(s.p));
        ctx.globalAlpha = a;
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, 7);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (document.hidden) setTimeout(frame, 350);
      else requestAnimationFrame(frame);
    }

    resize();
    window.addEventListener("resize", resize);
    if (reduced()) {
      /* static sky — still complete without animation */
      ctx.clearRect(0, 0, w, h);
      for (const s of stars) {
        ctx.globalAlpha = 0.5;
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, 7);
        ctx.fill();
      }
      return;
    }
    frame();
  }

  /* ── cinematic intro: black → one point of light → stars ─── */

  function cinematicIntro() {
    const intro = $("#spaceIntro");
    let fromCinema = false;
    try {
      fromCinema = sessionStorage.getItem("vidya-cinema") === "1";
      sessionStorage.removeItem("vidya-cinema");
    } catch (e) {}

    if (!intro) return;

    if (reduced()) {
      intro.classList.add("intro-fade");
      setTimeout(() => intro.remove(), 400);
      return;
    }

    const starsAt = fromCinema ? 900 : 300;
    const fadeAt  = fromCinema ? 1900 : 900;
    const goneAt  = fromCinema ? 3200 : 1900;

    setTimeout(() => intro.classList.add("intro-stars"), starsAt);
    setTimeout(() => intro.classList.add("intro-fade"), fadeAt);
    setTimeout(() => intro.remove(), goneAt);

    /* hero words arrive slightly after the stars */
    $$(".sp-hero [data-reveal]").forEach((el, i) => {
      setTimeout(() => el.classList.add("in"), starsAt + 500 + i * 180);
    });
  }

  /* ── reveal on scroll ────────────────────────────────────── */

  function observeReveals() {
    const items = $$("[data-reveal]");
    if (!("IntersectionObserver" in window) || reduced()) {
      items.forEach((el) => el.classList.add("in"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("in");
          io.unobserve(e.target);
        }
      }),
      { threshold: 0.15 }
    );
    items.forEach((el) => io.observe(el));

    setInterval(() => {
      const pending = $$("[data-reveal]:not(.in)");
      if (!pending.length) return;
      const limit = window.scrollY + window.innerHeight + 80;
      pending.forEach((el) => {
        if (el.getBoundingClientRect().top + window.scrollY < limit) el.classList.add("in");
      });
    }, 900);
    setTimeout(() => $$("[data-reveal]:not(.in)").forEach((el) => el.classList.add("in")), 8000);
  }

  /* ── black hole renderer (black-hole-utils/renderer.js) ── */
  function initBlackHole() {
    const canvas = document.getElementById("blackHoleCanvas");
    if (!canvas || typeof createBlackHoleRenderer !== "function") return;
    try {
      const renderer = createBlackHoleRenderer({ canvas });
      void renderer.ready.catch((err) => console.warn("[black hole]", err.message));
      renderer.ready.then(() => document.getElementById("bhLoader")?.classList.add("bh-done"));
      window.addEventListener("beforeunload", () => renderer.dispose());
    } catch (err) {
      console.warn("[black hole] unavailable:", err.message);
    }
  }

/* ── mission simulation (PLANETS from data.js) ───────────── */

  const PLANET_ROWS = [
    ["DISTANCE", "distance"],
    ["COMMUNICATION DELAY", "delay"],
    ["ENVIRONMENT", "environment"],
    ["CHALLENGES", "challenges"],
    ["AI APPLICATIONS", "ai"],
    ["SCIENTIFIC OBJECTIVES", "objectives"],
  ];

  function initMissionSim() {
    const btns = $("#planetButtons");
    const panel = $("#planetPanel");
    if (!btns || !panel || typeof PLANETS === "undefined") return;

    const render = (planet) => {
      panel.innerHTML = "";
      const title = document.createElement("p");
      title.className = "planet-name";
      title.textContent = planet.name;
      panel.appendChild(title);
      PLANET_ROWS.forEach(([label, key]) => {
        const row = document.createElement("div");
        row.className = "planet-row";
        const k = document.createElement("span");
        k.className = "planet-key";
        k.textContent = label;
        const v = document.createElement("span");
        v.className = "planet-val";
        v.textContent = planet[key] || "—";
        row.appendChild(k);
        row.appendChild(v);
        panel.appendChild(row);
      });
    };

    PLANETS.forEach((p, i) => {
      const b = document.createElement("button");
      b.className = "planet-btn" + (i === 0 ? " is-active" : "");
      b.dataset.planet = p.id;
      b.textContent = p.name;
      b.addEventListener("click", () => {
        $$(".planet-btn").forEach((x) => x.classList.toggle("is-active", x === b));
        render(p);
      });
      btns.appendChild(b);
    });

    render(PLANETS[0]);
  }

  /* ── knowledge fragments (SPACE_KNOWLEDGE from data.js) ──── */

  function initFragments() {
    const list = $("#fragmentList");
    if (!list || typeof SPACE_KNOWLEDGE === "undefined") return;
    SPACE_KNOWLEDGE.forEach((item) => {
      const wrap = document.createElement("div");
      wrap.className = "fragment";

      const q = document.createElement("button");
      q.className = "fragment-q";
      q.textContent = item.q;
      q.setAttribute("aria-expanded", "false");

      const a = document.createElement("div");
      a.className = "fragment-a";
      const p = document.createElement("p");
      p.textContent = item.a;
      a.appendChild(p);

      q.addEventListener("click", () => {
        const open = wrap.classList.toggle("open");
        q.setAttribute("aria-expanded", String(open));
      });

      wrap.appendChild(q);
      wrap.appendChild(a);
      list.appendChild(wrap);
    });
  }

  /* ── return to Vidya (stars dissolve into black) ─────────── */

  function initReturn() {
    $$("a[data-return]").forEach((a) =>
      a.addEventListener("click", () => {
        try { sessionStorage.setItem("vidya-return", "1"); } catch (e) {}
        /* navigation proceeds; the home page fades in from black */
      })
    );
  }

  /* ── boot ────────────────────────────────────────────────── */

  document.addEventListener("DOMContentLoaded", () => {
    initStarfield();
    cinematicIntro();
    observeReveals();
    initBlackHole();
  initMissionSim();
    initFragments();
    initReturn();
  });
})();

/* ── ask GINI about this world (opens /gini with the prompt prefilled) ── */
(function () {
  const btns = document.querySelectorAll(".ask-gini");
  btns.forEach((btn) =>
    btn.addEventListener("click", () => {
      try { sessionStorage.setItem("vidya-gini-prompt", btn.dataset.prompt); } catch (e) {}
      window.location.href = "gini/index.html";
    })
  );
})();
