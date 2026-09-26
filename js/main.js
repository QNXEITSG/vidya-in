/* ==========================================================================
   VIDYA — site behaviour
   Renders content from js/data.js, and powers:
   · liquid-glass header + navigation
   · buttery smooth scrolling (wheel easing) + parallax layers
   · ecosystem grid, filters, search, project modal
   · the fully animated Vidya × Space page (starfield, meteors, roadmap rail)
   ========================================================================== */

/* ---- SVG icon library (brand marks for each creation) ------------------- */

const ICONS = {
  orbit: `<svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <circle cx="20" cy="20" r="8" fill="currentColor" opacity="0.35"/>
    <circle cx="20" cy="20" r="5" fill="currentColor" opacity="0.65"/>
    <circle cx="20" cy="8" r="3.5" fill="currentColor" opacity="0.8"/>
    <circle cx="32" cy="26" r="3" fill="currentColor" opacity="0.6"/>
    <circle cx="10" cy="28" r="2.5" fill="currentColor" opacity="0.5"/>
    <circle cx="20" cy="20" r="13" stroke="currentColor" stroke-width="1" opacity="0.4"/>
    <circle cx="20" cy="20" r="17" stroke="currentColor" stroke-width="0.8" opacity="0.25"/>
  </svg>`,
  wave: `<svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <line x1="4" y1="20" x2="4" y2="20" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" opacity="0.5"/>
    <line x1="9" y1="16" x2="9" y2="24" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" opacity="0.7"/>
    <line x1="14" y1="11" x2="14" y2="29" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" opacity="0.9"/>
    <line x1="19" y1="8" x2="19" y2="32" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>
    <line x1="24" y1="11" x2="24" y2="29" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" opacity="0.9"/>
    <line x1="29" y1="15" x2="29" y2="25" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" opacity="0.7"/>
    <line x1="34" y1="18" x2="34" y2="22" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" opacity="0.5"/>
  </svg>`,
  dna: `<svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <path d="M14 6 Q22 13 14 20 Q6 27 14 34" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/>
    <path d="M26 6 Q18 13 26 20 Q34 27 26 34" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none" opacity="0.7"/>
    <line x1="14" y1="11" x2="26" y2="11" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" opacity="0.6"/>
    <line x1="11" y1="17" x2="29" y2="17" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" opacity="0.6"/>
    <line x1="11" y1="23" x2="29" y2="23" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" opacity="0.6"/>
    <line x1="14" y1="29" x2="26" y2="29" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" opacity="0.6"/>
    <circle cx="14" cy="11" r="2" fill="currentColor"/><circle cx="26" cy="11" r="2" fill="currentColor" opacity="0.7"/>
    <circle cx="11" cy="17" r="2" fill="currentColor"/><circle cx="29" cy="17" r="2" fill="currentColor" opacity="0.7"/>
    <circle cx="11" cy="23" r="2" fill="currentColor"/><circle cx="29" cy="23" r="2" fill="currentColor" opacity="0.7"/>
  </svg>`,
  code: `<svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <rect x="6" y="8" width="28" height="24" rx="4" stroke="currentColor" stroke-width="2" fill="currentColor" opacity="0.18"/>
    <rect x="6" y="8" width="28" height="8" rx="4" fill="currentColor" opacity="0.35"/>
    <circle cx="12" cy="12" r="1.5" fill="#fff" opacity="0.9"/><circle cx="17" cy="12" r="1.5" fill="#fff" opacity="0.7"/><circle cx="22" cy="12" r="1.5" fill="#fff" opacity="0.5"/>
    <path d="M13 22 L10 24.5 L13 27" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
    <path d="M27 22 L30 24.5 L27 27" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
    <line x1="23" y1="20" x2="17" y2="29" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" opacity="0.8"/>
  </svg>`,
  graph: `<svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <circle cx="20" cy="20" r="5" fill="currentColor" opacity="0.9"/>
    <circle cx="9" cy="12" r="3.5" fill="currentColor" opacity="0.6"/>
    <circle cx="31" cy="12" r="3.5" fill="currentColor" opacity="0.6"/>
    <circle cx="8" cy="30" r="3" fill="currentColor" opacity="0.45"/>
    <circle cx="32" cy="30" r="3" fill="currentColor" opacity="0.45"/>
    <circle cx="20" cy="34" r="3" fill="currentColor" opacity="0.5"/>
    <line x1="15" y1="17" x2="12" y2="14" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" opacity="0.5"/>
    <line x1="25" y1="17" x2="28" y2="14" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" opacity="0.5"/>
    <line x1="16" y1="23" x2="11" y2="28" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" opacity="0.5"/>
    <line x1="24" y1="23" x2="29" y2="28" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" opacity="0.5"/>
    <line x1="20" y1="25" x2="20" y2="31" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" opacity="0.5"/>
  </svg>`,
  sparkle: `<svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <path d="M20 6 L21.8 16.5 L32 20 L21.8 23.5 L20 34 L18.2 23.5 L8 20 L18.2 16.5 Z" stroke="currentColor" stroke-width="1.5" fill="currentColor" opacity="0.4"/>
    <circle cx="29" cy="9" r="2.5" fill="currentColor" opacity="0.6"/>
    <circle cx="11" cy="31" r="2" fill="currentColor" opacity="0.5"/>
    <path d="M10 10 L11 14 L14 15 L11 16 L10 20 L9 16 L6 15 L9 14 Z" fill="currentColor" opacity="0.55"/>
  </svg>`,
};

const STATUS_LABEL = {
  "Live": "live",
  "In Development": "dev",
  "Coming Soon": "soon",
};

/* ---- tiny helpers -------------------------------------------------------- */

const $  = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const byOrder = () => PROJECT_ORDER.map((id) => PROJECTS.find((p) => p.id === id)).filter(Boolean);
const arrow = () => `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>`;
const starIcon = () => `<svg class="glass-star" width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8L12 2z"/></svg>`;

/* ---- shared chrome: brand, footer, nav ----------------------------------- */

function renderChrome() {
  $$("[data-brand]").forEach((el) => (el.textContent = SITE.brand));
  $$("[data-brand-lab]").forEach((el) => (el.textContent = SITE.lab));
  $$("[data-brand-desc]").forEach((el) => (el.textContent = SITE.description));
  $$("[data-brand-email]").forEach((el) => {
    el.textContent = SITE.email;
    el.href = "mailto:" + SITE.email;
  });
  $("#year") && ($("#year").textContent = SITE.founded);

  const socials = $("#socialLinks");
  if (socials) {
    socials.innerHTML = SITE.social
      .map((s) => `<a href="${s.url}" target="_blank" rel="noopener">${s.name}</a>`)
      .join("");
  }
}

function initNav() {
  const toggle = $("#navToggle");
  const nav = $("#nav");
  if (toggle && nav) {
    toggle.addEventListener("click", () => {
      const open = nav.classList.toggle("open");
      toggle.classList.toggle("open", open);
      toggle.setAttribute("aria-expanded", String(open));
    });
    $$(".nav-link, .btn", nav).forEach((a) =>
      a.addEventListener("click", () => {
        nav.classList.remove("open");
        toggle.classList.remove("open");
        toggle.setAttribute("aria-expanded", "false");
      })
    );
  }
  const header = $("#siteHeader");
  if (header) {
    const onScroll = () => header.classList.toggle("scrolled", window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }
}

/* ---- buttery smooth scrolling (wheel easing + smooth anchors) ------------- */

function initSmoothScroll() {
  if (window.matchMedia("(pointer: coarse)").matches) return; // let touch scroll natively

  let target = window.scrollY;
  let current = window.scrollY;
  let raf = null;

  const maxScroll = () =>
    Math.max(0, document.documentElement.scrollHeight - window.innerHeight);

  const loop = () => {
    current += (target - current) * 0.115;
    const max = maxScroll();
    if (current > max) current = max;
    window.scrollTo(0, current);
    if (Math.abs(target - current) < 0.6) {
      raf = null;
      return;
    }
    raf = requestAnimationFrame(loop);
  };
  const start = () => { if (raf === null) raf = requestAnimationFrame(loop); };

  window.addEventListener(
    "wheel",
    (e) => {
      if (e.ctrlKey || e.defaultPrevented) return;
      if (document.body.style.overflow === "hidden") return; // modal open — let it scroll
      let dy = e.deltaY;
      if (e.deltaMode === 1) dy *= 18;
      else if (e.deltaMode === 2) dy *= window.innerHeight;
      const next = Math.max(0, Math.min(target + dy, maxScroll()));
      if (next === target) return;
      e.preventDefault();
      target = next;
      start();
    },
    { passive: false }
  );

  /* stay in sync with native scrolling (keyboard, drag, devtools) */
  window.addEventListener(
    "scroll",
    () => { if (raf === null) { target = window.scrollY; current = window.scrollY; } },
    { passive: true }
  );

  /* same-page anchors glide with the same easing */
  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href*="#"]');
    if (!a || a.target === "_blank") return;
    const url = new URL(a.href, location.href);
    if (url.pathname !== location.pathname || !url.hash) return;
    const el = document.getElementById(url.hash.slice(1));
    if (!el) return;
    e.preventDefault();
    const y = Math.min(el.getBoundingClientRect().top + window.scrollY - 70, maxScroll());
    target = y;
    if (history.pushState) history.pushState(null, "", url.hash);
    start();
  });
}

/* ---- parallax layers ------------------------------------------------------ */

function initParallax() {
  const els = $$("[data-parallax]");
  if (!els.length) return;
  let ticking = false;
  const update = () => {
    const y = window.scrollY;
    els.forEach((el) => {
      const speed = parseFloat(el.dataset.parallax) || 0.2;
      el.style.setProperty("--py", (y * speed).toFixed(1) + "px");
    });
    ticking = false;
  };
  window.addEventListener("scroll", () => {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }, { passive: true });
  update();
}

/* ---- stats (count-up on scroll) ------------------------------------------ */

function renderStats() {
  const wrap = $("#statsGrid");
  if (!wrap) return;
  wrap.innerHTML = SITE.stats
    .map(
      (s) => `<div class="stat">
        <span class="stat-value" data-count="${s.value}" data-suffix="${s.suffix || ""}">0</span>
        <span class="stat-label">${s.label}</span>
      </div>`
    )
    .join("");

  const animate = (el) => {
    const target = Number(el.dataset.count);
    const suffix = el.dataset.suffix || "";
    const dur = 1300;
    const t0 = performance.now();
    const tick = (t) => {
      const p = Math.min((t - t0) / dur, 1);
      el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3))) + suffix;
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  const io = new IntersectionObserver(
    (entries) => entries.forEach((e) => {
      if (e.isIntersecting) {
        $$("[data-count]", e.target).forEach(animate);
        io.disconnect();
      }
    }),
    { threshold: 0.4 }
  );
  io.observe(wrap);
}

/* ---- cards ---------------------------------------------------------------- */

function statusBadge(status) {
  return `<span class="badge badge-${STATUS_LABEL[status] || "dev"}">${status}</span>`;
}

function backendTag(p) {
  const state = p.backend === "connected" ? "connected" : "to be connected";
  return `<span class="backend-tag">[ backend · ${state} ]</span>`;
}

function cardHTML(p, index) {
  const num = String(index + 1).padStart(2, "0");
  const action = p.url
    ? `<a class="card-launch" href="${p.url}">Launch ${p.name} ${arrow()}</a>`
    : p.teaser
      ? `<button class="card-launch card-launch-ghost" data-open="${p.id}">Be the first to know</button>`
      : `<button class="card-launch card-launch-ghost" data-open="${p.id}">See details</button>`;
  return `
  <article class="ecard" id="${p.id}" style="--accent:${p.accent};--soft:${p.soft}" data-reveal>
    <div class="ecard-top">
      <span class="ecard-num" aria-hidden="true">${num}</span>
      ${statusBadge(p.status)}
    </div>
    <div class="ecard-icon" aria-hidden="true">${ICONS[p.icon] || ""}</div>
    <h3 class="ecard-name">${p.name}</h3>
    <p class="ecard-cat">${p.category}</p>
    <p class="ecard-tagline">${p.tagline}</p>
    ${backendTag(p)}
    ${action}
  </article>`;
}

function renderGrid(target, list) {
  if (!target) return;
  target.innerHTML = list.map(cardHTML).join("");
  $$("[data-open]", target).forEach((btn) =>
    btn.addEventListener("click", () => openModal(btn.dataset.open))
  );
  observeReveals(target);
}

function renderEcosystem() {
  renderGrid($("#ecosystemGrid"), byOrder());
}

/* ---- home: Gini spotlight + values ---------------------------------------- */

function renderSpotlight() {
  const wrap = $("#spotlight");
  if (!wrap) return;
  const p = PROJECTS.find((x) => x.featured) || byOrder()[0];
  wrap.style.setProperty("--accent", p.accent);
  wrap.innerHTML = `
    <div class="spot-visual" aria-hidden="true">
      <div class="spot-orbit">
        <div class="spot-core"></div>
        <span class="spot-moon m1"></span><span class="spot-moon m2"></span><span class="spot-moon m3"></span>
      </div>
    </div>
    <div class="spot-body">
      <p class="eyebrow eyebrow-light">Flagship creation · ${SITE.lab}</p>
      <h2>Meet ${p.name}.</h2>
      <p class="spot-lede">${p.desc}</p>
      <ul class="spot-points">
        ${p.points.map((pt) => `<li>${pt}</li>`).join("")}
      </ul>
      <div class="spot-actions">
        ${p.url ? `<a class="btn btn-dark" href="${p.url}">Launch ${p.name} ${arrow()}</a>` : ""}
        <a class="btn btn-ghost" href="projects.html#${p.id}">Explore in the ecosystem</a>
      </div>
    </div>`;
}

function renderValues(target) {
  if (!target) return;
  target.innerHTML = VALUES.map(
    (v) => `<article class="value-card" style="--accent:${v.accent}" data-reveal>
      <span class="value-dot" aria-hidden="true"></span>
      <h3>${v.title}</h3>
      <p>${v.text}</p>
    </article>`
  ).join("");
}

function renderTimeline(target) {
  if (!target) return;
  target.innerHTML = TIMELINE.map(
    (t) => `<li class="tl-item" data-reveal>
      <span class="tl-step">${t.step}</span>
      <div><h3>${t.title}</h3><p>${t.text}</p></div>
    </li>`
  ).join("");
}

/* ---- projects page: filters + search -------------------------------------- */

function initProjectsPage() {
  const grid = $("#projectsGrid");
  if (!grid) return;

  const chipsWrap = $("#categoryChips");
  const statusSel = $("#statusFilter");
  const search = $("#searchInput");
  const count = $("#resultCount");
  const categories = ["All", ...new Set(byOrder().map((p) => p.category))];
  const state = { category: "All", status: "All", q: "" };

  const param = new URLSearchParams(location.search).get("category");
  if (param && categories.includes(param)) state.category = param;

  chipsWrap.innerHTML = categories
    .map(
      (c) =>
        `<button class="chip ${c === state.category ? "is-active" : ""}" data-cat="${c}">${c}</button>`
    )
    .join("");

  const apply = () => {
    let list = byOrder();
    if (state.category !== "All") list = list.filter((p) => p.category === state.category);
    if (state.status !== "All") list = list.filter((p) => p.status === state.status);
    if (state.q) {
      const q = state.q.toLowerCase();
      list = list.filter((p) =>
        [p.name, p.category, p.tagline, p.desc].join(" ").toLowerCase().includes(q)
      );
    }
    renderGrid(grid, list);
    count.textContent = `Showing ${list.length} of ${PROJECTS.length} creations`;
    $("#emptyState").hidden = list.length !== 0;
  };

  chipsWrap.addEventListener("click", (e) => {
    const chip = e.target.closest(".chip");
    if (!chip) return;
    state.category = chip.dataset.cat;
    $$(".chip", chipsWrap).forEach((c) => c.classList.toggle("is-active", c === chip));
    apply();
  });

  statusSel.addEventListener("change", () => {
    state.status = statusSel.value;
    apply();
  });

  search.addEventListener("input", () => {
    state.q = search.value.trim();
    apply();
  });

  apply();

  /* deep link: projects.html#gini opens that project's modal */
  const hash = decodeURIComponent(location.hash.replace("#", ""));
  if (hash && PROJECTS.some((p) => p.id === hash)) openModal(hash);
}

/* ---- modal ----------------------------------------------------------------- */

function openModal(id) {
  const overlay = $("#modalOverlay");
  const dialog = $("#modalDialog");
  if (!overlay || !dialog) return;
  const p = PROJECTS.find((x) => x.id === id);
  if (!p) return;

  dialog.style.setProperty("--accent", p.accent);
  dialog.style.setProperty("--soft", p.soft);
  dialog.innerHTML = `
    <button class="modal-close" aria-label="Close details">&times;</button>
    <header class="modal-head">
      <span class="ecard-icon modal-icon" aria-hidden="true">${ICONS[p.icon] || ""}</span>
      <div>
        ${statusBadge(p.status)}
        <h3 id="modalTitle">${p.name}</h3>
        <p class="modal-cat">${p.category}</p>
        ${backendTag(p)}
      </div>
    </header>
    <p class="modal-tagline">“${p.tagline}”</p>
    ${p.status === "Live"
      ? `<p class="modal-desc">${p.desc}</p>`
      : `<p class="modal-desc">Still in the forge. The details stay sealed on purpose — the reveal is part of the fun.</p>`}
    ${
      p.status === "Live" && p.points.length
        ? `<ul class="modal-points">${p.points.map((pt) => `<li>${pt}</li>`).join("")}</ul>`
        : ""
    }
    <footer class="modal-foot">
      ${
        p.url
          ? `<a class="btn btn-dark" href="${p.url}">Launch ${p.name} ${arrow()}</a>`
          : `<a class="btn btn-dark" href="contact.html">Get notified at launch</a>`
      }
      <button class="btn btn-ghost" data-close>Close</button>
    </footer>`;

  overlay.classList.add("open");
  document.body.style.overflow = "hidden";
  $(".modal-close", dialog).addEventListener("click", closeModal);
  $("[data-close]", dialog).addEventListener("click", closeModal);
  $(".modal-close", dialog).focus();
}

function closeModal() {
  const overlay = $("#modalOverlay");
  if (!overlay) return;
  overlay.classList.remove("open");
  document.body.style.overflow = "";
}

function initModal() {
  const overlay = $("#modalOverlay");
  if (!overlay) return;
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) closeModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeModal();
  });
}

/* ---- reveal on scroll ------------------------------------------------------- */

let revealObserver;
let revealFailsafe = null;

/* Safety net: if IntersectionObserver never fires (suspended/hidden frames),
   reveal anything near the viewport on a timer — and everything after 9s. */
function startRevealFailsafe() {
  if (revealFailsafe) return;
  revealFailsafe = setInterval(() => {
    const pending = $$("[data-reveal]:not(.in)");
    if (!pending.length) {
      clearInterval(revealFailsafe);
      revealFailsafe = null;
      return;
    }
    const limit = window.scrollY + window.innerHeight + 80;
    let remaining = false;
    pending.forEach((el) => {
      const top = el.getBoundingClientRect().top + window.scrollY;
      if (top < limit) el.classList.add("in");
      else remaining = true;
    });
    if (!remaining) {
      clearInterval(revealFailsafe);
      revealFailsafe = null;
    }
  }, 900);
  setTimeout(() => {
    if (revealFailsafe) {
      clearInterval(revealFailsafe);
      revealFailsafe = null;
    }
    $$("[data-reveal]:not(.in)").forEach((el) => el.classList.add("in"));
  }, 9000);
}

function observeReveals(root) {
  if (!revealObserver) {
    revealObserver = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("in");
          revealObserver.unobserve(e.target);
        }
      }),
      { threshold: 0.12 }
    );
  }
  const items = $$("[data-reveal]", root || document);
  items.forEach((el, i) => {
    if (el.classList.contains("in")) return;
    if (!el.style.transitionDelay) {
      const wrap = el.closest("[data-stagger]");
      const idx = wrap ? Array.from(wrap.children).indexOf(el) : i % 3;
      el.style.transitionDelay = (idx % 6) * 90 + "ms";
    }
    revealObserver.observe(el);
  });
  startRevealFailsafe();
}

/* ---- VIDYA × SPACE page ------------------------------------------------------ */

/* Honest, page-local counters — every number here is literally true */
const spaceLive = { meteors: 0, passes: 0, stars: 0, start: Date.now() };

/* Renders the live band + wires nothing fake: time on page, meteors seen,
   stars currently in the canvas sky, satellite passes. */
function renderSpaceLive() {
  const grid = $("#telemetryGrid");
  if (!grid) return;
  grid.innerHTML = SPACE_LIVE
    .map(
      (s) => `<div class="tele-item" data-live="${s.id}">
        <span class="tele-value">—</span>
        <span class="tele-label"><span class="live-dot" aria-hidden="true"></span>${s.label}</span>
      </div>`
    )
    .join("");

  const render = () => {
    const secs = Math.floor((Date.now() - spaceLive.start) / 1000);
    const mm = String(Math.floor(secs / 60)).padStart(2, "0");
    const ss = String(secs % 60).padStart(2, "0");
    const values = {
      time: `${mm}:${ss}`,
      meteors: String(spaceLive.meteors),
      stars: String(spaceLive.stars),
      passes: String(spaceLive.passes),
    };
    SPACE_LIVE.forEach((s) => {
      const el = grid.querySelector(`[data-live="${s.id}"] .tele-value`);
      if (el && values[s.id] !== undefined) el.textContent = values[s.id];
    });
  };
  render();
  setInterval(render, 1000);
}

/* an occasional satellite drifting across the whole window */
function spawnSatPass() {
  if (document.hidden) { setTimeout(spawnSatPass, 8000); return; }
  const wrap = document.createElement("div");
  wrap.className = "sat-pass";
  wrap.setAttribute("aria-hidden", "true");
  const dy = 70 + Math.random() * 150;
  const dur = 9000 + Math.random() * 9000;
  const angle = (Math.atan2(dy, window.innerWidth) * 180) / Math.PI;
  wrap.style.top = (12 + Math.random() * 50) + "vh";
  wrap.style.setProperty("--sat-dy", dy.toFixed(0) + "px");
  wrap.innerHTML =
    `<div class="sat-inner" style="transform: rotate(${angle.toFixed(1)}deg)">
      <span class="sat-trail"></span><span class="sat-body"></span>
    </div>`;
  document.body.appendChild(wrap);
  spaceLive.passes++;
  wrap.addEventListener("animationend", () => wrap.remove());
  requestAnimationFrame(() => { wrap.style.animation = `sat-fly ${dur}ms linear forwards`; });
  setTimeout(spawnSatPass, 15000 + Math.random() * 15000);
}

function initSpacePage() {
  const canvas = document.getElementById("starCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  let stars = [], meteors = [], w = 0, h = 0;

  function resize() {
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = w + "px";
    canvas.style.height = h + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.min(280, Math.floor((w * h) / 6000));
    stars = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: Math.random() * 1.3 + 0.3,
      p: Math.random() * Math.PI * 2,
      s: 0.4 + Math.random() * 1.3,
      drift: 0.015 + Math.random() * 0.05,
    }));
  }

  function spawnMeteor() {
    if (meteors.length < 6) {
      meteors.push({
        x: w * 0.15 + Math.random() * w * 0.8,
        y: Math.random() * h * 0.35,
        vx: -(3.6 + Math.random() * 4),
        vy: 2.2 + Math.random() * 2,
        life: 0,
        max: 55 + Math.random() * 45,
      });
    }
    setTimeout(spawnMeteor, 3200 + Math.random() * 5400);
  }

  let t = 0;
  function frame() {
    t += 0.016;
    ctx.clearRect(0, 0, w, h);
    for (const s of stars) {
      s.p += 0.02 * s.s;
      s.x += s.drift;
      if (s.x > w + 2) s.x = -2;
      const a = 0.3 + 0.6 * (0.5 + 0.5 * Math.sin(s.p));
      ctx.globalAlpha = a;
      ctx.fillStyle = s.r > 1.15 ? "#f5e6b8" : "#dfe4ff";
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, 7);
      ctx.fill();
    }
    meteors = meteors.filter((m) => m.life < m.max);
    for (const m of meteors) {
      m.life++;
      m.x += m.vx;
      m.y += m.vy;
      const fade = 1 - m.life / m.max;
      const grad = ctx.createLinearGradient(m.x, m.y, m.x - m.vx * 11, m.y - m.vy * 11);
      grad.addColorStop(0, `rgba(245, 230, 184, ${0.85 * fade})`);
      grad.addColorStop(1, "rgba(245, 230, 184, 0)");
      ctx.globalAlpha = 1;
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(m.x, m.y);
      ctx.lineTo(m.x - m.vx * 11, m.y - m.vy * 11);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    if (document.hidden) setTimeout(frame, 350);
    else requestAnimationFrame(frame);
  }

  resize();
  window.addEventListener("resize", resize);
  frame();
  setTimeout(spawnMeteor, 1800);
  renderSpaceLive();
  setTimeout(spawnSatPass, 6000);

  /* roadmap rail fills as you scroll through the phases */
  const rail = $(".sp-rail-fill");
  const roadmap = document.getElementById("roadmap");
  if (rail && roadmap) {
    const onScroll = () => {
      const r = roadmap.getBoundingClientRect();
      const total = r.height - window.innerHeight * 0.4;
      const passed = Math.min(Math.max(window.innerHeight * 0.72 - r.top, 0), Math.max(total, 1));
      rail.style.height = (total > 0 ? (passed / total) * 100 : 0) + "%";
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }
}

/* ---- contact form (front-end demo) ------------------------------------------ */

function initContactForm() {
  const form = $("#contactForm");
  if (!form) return;
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = $("#cf-name").value.trim();
    $("#formSuccess").hidden = false;
    $("#formSuccess").textContent =
      `Thank you, ${name || "friend"} — your message is in. Vidya reads everything personally and will reply soon.`;
    form.reset();
  });
}

/* ---- glitch page transition (scratch wipe, blended backgrounds) ------------- */

const GLITCH_COLORS = {
  home:  { src: "#f3e9d2", mid: "#c9ab6f" },
  space: { src: "#020207", mid: "#1c1733" },
  black: { src: "#050509", mid: "#141322" },
};

function pageKind() {
  if (document.body.classList.contains("home-page")) return "home";
  if (document.body.classList.contains("space-page")) return "space";
  return "black";
}

function ensureGlitchOverlay() {
  let overlay = document.getElementById("glitchOverlay");
  if (!overlay) {
    overlay = document.createElement("div");
    overlay.className = "glitch-overlay";
    overlay.id = "glitchOverlay";
    overlay.setAttribute("aria-hidden", "true");
    document.body.appendChild(overlay);
  }
  return overlay;
}

function buildGlitchBands(overlay, from, to) {
  overlay.innerHTML = "";
  const a = GLITCH_COLORS[from] || GLITCH_COLORS.black;
  const b = GLITCH_COLORS[to] || GLITCH_COLORS.black;
  overlay.style.setProperty("--panel-dest", b.src);
  overlay.style.setProperty("--panel-src", a.src);

  const count = 7;                       /* seven folding blinds */
  const bandH = 100 / count;
  for (let i = 0; i < count; i++) {
    const band = document.createElement("div");
    band.className = "go-panel" + (i % 2 === 1 ? " go-panel-hot" : "");
    band.style.top = (i * bandH - 0.3) + "%";
    band.style.height = (bandH + 0.6) + "%";
    band.style.animationDelay = (i * 70) + "ms";
    overlay.appendChild(band);
  }
  const flash = document.createElement("div");
  flash.className = "go-flash";
  overlay.appendChild(flash);
}

function glitchNavigate(url) {
  const from = pageKind();
  const to = /space\.html/.test(url) ? "space" : (/index\.html/.test(url) ? "home" : "black");
  if (from === to) { window.location.href = url; return; }
  const overlay = ensureGlitchOverlay();
  buildGlitchBands(overlay, from, to);
  document.body.classList.add("glitching");
  overlay.classList.add("active");
  setTimeout(() => {
    try { sessionStorage.setItem("vidya-glitch", JSON.stringify({ from, to })); } catch (e) {}
    window.location.href = url;
  }, 1350);
}

function playGlitchIncoming() {
  let data = null;
  try {
    data = JSON.parse(sessionStorage.getItem("vidya-glitch"));
    sessionStorage.removeItem("vidya-glitch");
  } catch (e) {}
  if (!data || data.to !== pageKind()) return;
  const overlay = ensureGlitchOverlay();
  buildGlitchBands(overlay, data.from, data.to);
  overlay.classList.add("active", "exiting");
  setTimeout(() => {
    overlay.classList.remove("active", "exiting");
    overlay.innerHTML = "";
  }, 1600);
}

function initGlitchLinks() {
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[data-glitch]");
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || a.target === "_blank") return;
    e.preventDefault();
    glitchNavigate(a.href);
  });
}

/* ---- home page (Vedic landing): wire the Gini tab --------------------------- */

function initHomePage() {
  const giniLink = document.getElementById("launchGini");
  if (!giniLink) return;
  const gini = PROJECTS.find((p) => p.id === "gini");
  if (gini && gini.url) giniLink.href = gini.url;
}

/* ---- boot -------------------------------------------------------------------- */

document.addEventListener("DOMContentLoaded", () => {
  renderChrome();
  initNav();
  initSmoothScroll();
  initParallax();
  renderStats();
  renderEcosystem();
  renderSpotlight();
  renderValues($("#valuesGrid"));
  renderValues($("#valuesGridAbout"));
  renderTimeline($("#timeline"));
  initProjectsPage();
  initModal();
  initContactForm();
  initSpacePage();
  observeReveals();
  initHomePage();
  initGlitchLinks();
  playGlitchIncoming();
});
