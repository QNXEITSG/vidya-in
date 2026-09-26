/* ==========================================================================
   VIDYA — home page behaviour (monochrome editorial)
   Subtle reveal · veil transitions:  Home→GINI fade · Home→Space cinematic
   ========================================================================== */

(function () {
  "use strict";

  const $  = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ── reveal on scroll (with honest fallback) ─────────────── */

  let revealObserver = null;
  function observeReveals() {
    const items = $$("[data-reveal]");
    if (!("IntersectionObserver" in window) || reduced()) {
      items.forEach((el) => el.classList.add("in"));
      return;
    }
    revealObserver = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("in");
          revealObserver.unobserve(e.target);
        }
      }),
      { threshold: 0.12 }
    );
    items.forEach((el) => revealObserver.observe(el));

    /* failsafe: near-viewport items reveal on a timer, everything after 8s */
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
    /* screen black → one tiny point of light → stars (handled by /space) */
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

  /* ── returning from Space: black, then VIDYA fades in ────── */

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
    setTimeout(() => {
      document.body.classList.remove("arriving", "arrived");
    }, 1200);
  }

  /* ── boot ────────────────────────────────────────────────── */

  document.addEventListener("DOMContentLoaded", () => {
    observeReveals();
    initTransitions();
    arrive();
    $("#year");
  });
})();
