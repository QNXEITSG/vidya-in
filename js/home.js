/* ==========================================================================
   VIDYA — home page behaviour (Apple-level restraint)
   Gentle reveal · ambient cursor light · veil transitions
   ========================================================================== */

(function () {
  "use strict";

  const $  = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const coarse = () => window.matchMedia("(pointer: coarse)").matches;

  /* ── reveal on scroll (gentle, with honest fallback) ─────── */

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
      { threshold: 0.14 }
    );
    items.forEach((el) => io.observe(el));

    setInterval(() => {
      const pending = $$("[data-reveal]:not(.in)");
      if (!pending.length) return;
      const limit = window.scrollY + window.innerHeight + 60;
      pending.forEach((el) => {
        if (el.getBoundingClientRect().top + window.scrollY < limit) el.classList.add("in");
      });
    }, 900);
  }

  /* ── cursor-reactive ambient light (desktop only, whisper) ── */

  function initAmbientLight() {
    if (coarse()) return;
    const light = $("#atmoLight");
    if (!light) return;

    let tx = window.innerWidth * 0.5, ty = window.innerHeight * 0.4;
    let cx = tx, cy = ty, raf = null;

    const loop = () => {
      cx += (tx - cx) * 0.045;   /* very slow, expensive-feeling drift */
      cy += (ty - cy) * 0.045;
      light.style.setProperty("--lx", cx.toFixed(1) + "px");
      light.style.setProperty("--ly", cy.toFixed(1) + "px");
      if (Math.abs(tx - cx) > 0.5 || Math.abs(ty - cy) > 0.5) raf = requestAnimationFrame(loop);
      else raf = null;
    };

    window.addEventListener("mousemove", (e) => {
      tx = e.clientX; ty = e.clientY;
      if (!raf) raf = requestAnimationFrame(loop);
    }, { passive: true });
  }

  /* ── veil transitions ────────────────────────────────────── */

  const veil = () => $("#veil");

  function fadeTo(url) {
    const v = veil();
    v.classList.add("on");
    setTimeout(() => { window.location.href = url; }, 420);
  }

  function cinemaTo(url) {
    const v = veil();
    v.classList.add("on");
    try { sessionStorage.setItem("vidya-cinema", "1"); } catch (e) {}
    setTimeout(() => v.classList.add("cinema"), 520);
    setTimeout(() => { window.location.href = url; }, 1500);
  }

  function initTransitions() {
    $$("a[data-fade]").forEach((a) =>
      a.addEventListener("click", (e) => {
        if (e.metaKey || e.ctrlKey || a.target === "_blank") return;
        e.preventDefault();
        if (reduced()) { window.location.href = a.href; return; }
        fadeTo(a.href);
      })
    );
    $$("a[data-cinema]").forEach((a) =>
      a.addEventListener("click", (e) => {
        if (e.metaKey || e.ctrlKey || a.target === "_blank") return;
        e.preventDefault();
        if (reduced()) { window.location.href = a.href; return; }
        cinemaTo(a.href);
      })
    );
  }

  /* ── arriving back from Space ────────────────────────────── */

  function arrive() {
    let returning = false;
    try {
      returning = sessionStorage.getItem("vidya-return") === "1";
      sessionStorage.removeItem("vidya-return");
    } catch (e) {}
    if (!returning || reduced()) return;
    document.body.classList.add("arriving");
    requestAnimationFrame(() =>
      requestAnimationFrame(() => document.body.classList.add("arrived"))
    );
    setTimeout(() => document.body.classList.remove("arriving", "arrived"), 1200);
  }

  /* ── boot ────────────────────────────────────────────────── */

  document.addEventListener("DOMContentLoaded", () => {
    observeReveals();
    initAmbientLight();
    initTransitions();
    arrive();
  });

  /* arrive styles (CSS hooks) */
  const style = document.createElement("style");
  style.textContent =
    "body.arriving main,body.arriving .topnav,body.arriving .foot{opacity:0}" +
    "body.arriving main,body.arriving .topnav,body.arriving .foot{transition:opacity .9s cubic-bezier(.22,1,.36,1)}" +
    "body.arrived main,body.arrived .topnav,body.arrived .foot{opacity:1}";
  document.head.appendChild(style);
})();

  /* ── scroll choreography: hero parallax + atmosphere shift + cue fade ── */
  function initScrollFx() {
    if (reduced()) return;
    const heroInner = document.querySelector(".hero");
    const cue = document.querySelector(".scroll-cue");
    const a = document.querySelector(".atmo-a");
    const b = document.querySelector(".atmo-b");
    let tick = false;
    window.addEventListener("scroll", () => {
      if (tick) return;
      tick = true;
      requestAnimationFrame(() => {
        const y = window.scrollY;
        if (heroInner) heroInner.style.transform = "translateY(" + (y * -0.08).toFixed(1) + "px)";
        if (a) a.style.marginTop = (y * -0.04).toFixed(1) + "px";
        if (b) b.style.marginTop = (y * 0.03).toFixed(1) + "px";
        if (cue) cue.style.opacity = Math.max(0, 1 - y / 160).toFixed(2);
        tick = false;
      });
    }, { passive: true });
  }
  document.addEventListener("DOMContentLoaded", initScrollFx);
