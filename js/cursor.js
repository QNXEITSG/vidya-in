/* ==========================================================================
   QUANTUM CURSOR — the cloud loader rides the pointer across all pages
   Lerp-smooth follow · particles keep their orbit animations ·
   hidden on touch + reduced motion · native cursor stays visible
   ========================================================================== */

(function () {
  "use strict";

  if (window.matchMedia("(pointer: coarse)").matches) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const el = document.createElement("div");
  el.className = "qc-cursor";
  el.setAttribute("aria-hidden", "true");
  el.innerHTML =
    '<div class="cloud-stage">' +
    '<div class="cl-p cl-red"><i></i></div>' +
    '<div class="cl-p cl-blue"><i></i></div>' +
    '<div class="cl-p cl-yellow"><i></i></div>' +
    '<div class="cl-p cl-green"><i></i></div>' +
    "</div>";
  document.body.appendChild(el);

  let tx = window.innerWidth / 2, ty = window.innerHeight / 2;
  let cx = tx, cy = ty, raf = null;

  const loop = () => {
    cx += (tx - cx) * 0.16;
    cy += (ty - cy) * 0.16;
    el.style.transform = "translate3d(" + cx.toFixed(1) + "px," + cy.toFixed(1) + "px,0)";
    if (Math.abs(tx - cx) > 0.4 || Math.abs(ty - cy) > 0.4) raf = requestAnimationFrame(loop);
    else raf = null;
  };

  window.addEventListener("mousemove", (e) => {
    tx = e.clientX;
    ty = e.clientY;
    el.style.opacity = "1";
    if (!raf) raf = requestAnimationFrame(loop);
  }, { passive: true });

  document.addEventListener("mouseleave", () => { el.style.opacity = "0"; });
  document.addEventListener("mouseenter", () => { el.style.opacity = "1"; });
})();
