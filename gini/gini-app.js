/* ==========================================================================
   GINI — Manager at VIDYA · app logic
   Fresh conversation every visit · temporary in-memory state only
   Streaming when the backend supports it · honest error handling
   ========================================================================== */

(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const reduced = () => document.documentElement.classList.contains("reduce-motion") ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ── elements ────────────────────────────────────────────── */

  const welcome = $("welcome"), conversation = $("conversation");
  const chatCol = $("chatCol"), chatScroll = $("chatScroll");
  const facts = $("facts"), factText = $("factText");
  const composer1 = $("composer"), composer2 = $("composer2");
  const setStatus = $("setStatus");
  const settingsPop = $("settingsPop"), settingsBtn = $("settingsBtn");

  let history = [];          /* [{role, content}] — memory only */
  let generating = false;
  let aborter = null;
  let factTimer = null;

  const input = () => generating || document.hidden ? null : ($("input2").hidden ? $("input") : $("input2"));

  /* ── base url: same-origin function; localhost falls back to local backend ── */
  const isLocal = ["localhost", "127.0.0.1"].includes(location.hostname);
  const BASE = isLocal ? "http://localhost:8000" : "";

  /* ── space facts (real, short) ───────────────────────────── */
  const FACTS = [
    "A day on Venus is longer than its year.",
    "Neutron stars can rotate hundreds of times per second.",
    "Space is completely silent — there is no air to carry sound.",
    "Light from the Sun takes about 8 minutes to reach us.",
    "Saturn is less dense than water — it would float.",
    "There are more stars in the universe than grains of sand on Earth.",
    "The Moon’s footprints could last millions of years.",
    "Jupiter’s magnetic field is the largest structure in the solar system.",
  ];

  /* ── tiny safe markdown renderer ─────────────────────────── */
  function esc(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
  }
  function inline(s) {
    return s
      .replace(/`([^`]+)`/g, "<code>$1</code>")
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/(^|[^*])\*([^*]+)\*/g, "$1<em>$2</em>")
      .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g,
        '<a href="$2" target="_blank" rel="noopener">$1</a>');
  }
  function md(src) {
    const lines = esc(src).split("\n");
    let html = "", i = 0;
    while (i < lines.length) {
      const L = lines[i];
      if (/^```/.test(L)) {
        const buf = [];
        i++;
        while (i < lines.length && !/^```/.test(lines[i])) { buf.push(lines[i]); i++; }
        i++;
        html += "<pre><code>" + buf.join("\n") + "</code></pre>";
        continue;
      }
      if (/^#{1,4} /.test(L)) { html += "<h3>" + inline(L.replace(/^#{1,4} /, "")) + "</h3>"; i++; continue; }
      if (/^> /.test(L)) {
        const buf = [];
        while (i < lines.length && /^> /.test(lines[i])) { buf.push(lines[i].replace(/^> /, "")); i++; }
        html += "<blockquote>" + inline(buf.join(" ")) + "</blockquote>";
        continue;
      }
      if (/^\|/.test(L)) {
        const rows = [];
        while (i < lines.length && /^\|/.test(lines[i])) {
          const cells = lines[i].split("|").slice(1, -1).map(c => c.trim());
          if (!cells.every(c => /^:?-{2,}:?$/.test(c))) rows.push(cells);
          i++;
        }
        if (rows.length) {
          html += "<table><tr>" + rows[0].map(c => "<th>" + inline(c) + "</th>").join("") + "</tr>";
          rows.slice(1).forEach(r => {
            html += "<tr>" + r.map(c => "<td>" + inline(c) + "</td>").join("") + "</tr>";
          });
          html += "</table>";
        }
        continue;
      }
      if (/^[-*] /.test(L)) {
        const buf = [];
        while (i < lines.length && /^[-*] /.test(lines[i])) { buf.push("<li>" + inline(lines[i].replace(/^[-*] /, "")) + "</li>"); i++; }
        html += "<ul>" + buf.join("") + "</ul>";
        continue;
      }
      if (/^\d+\. /.test(L)) {
        const buf = [];
        while (i < lines.length && /^\d+\. /.test(lines[i])) { buf.push("<li>" + inline(lines[i].replace(/^\d+\. /, "")) + "</li>"); i++; }
        html += "<ol>" + buf.join("") + "</ol>";
        continue;
      }
      if (L.trim() === "") { i++; continue; }
      const buf = [L];
      i++;
      while (i < lines.length && lines[i].trim() !== "" && !/^(#{1,4} |```|[-*] |\d+\. |> |\||)/.test(lines[i]) === false && lines[i].trim() !== "") {
        if (/^(#{1,4} |```|[-*] |\d+\. |> )/.test(lines[i]) || /^\|/.test(lines[i])) break;
        buf.push(lines[i]); i++;
      }
      html += "<p>" + inline(buf.join(" ")) + "</p>";
    }
    return html;
  }

  /* ── scroll helper ───────────────────────────────────────── */
  function scrollBottom() {
    chatScroll.scrollTop = chatScroll.scrollHeight;
  }

  /* ── message rendering ───────────────────────────────────── */
  function addUser(text) {
    const m = document.createElement("div");
    m.className = "msg msg-user";
    const who = document.createElement("span");
    who.className = "who"; who.textContent = "You";
    const body = document.createElement("div");
    body.className = "body";
    const p = document.createElement("p");
    p.style.margin = "0"; p.textContent = text;
    body.appendChild(p);
    m.appendChild(who); m.appendChild(body);
    chatCol.appendChild(m);
    scrollBottom();
  }

  function addGini() {
    const m = document.createElement("div");
    m.className = "msg msg-gini streaming";
    const who = document.createElement("span");
    who.className = "who"; who.textContent = "GINI";
    const body = document.createElement("div");
    body.className = "body";
    const p = document.createElement("p");
    body.appendChild(p);
    m.appendChild(who); m.appendChild(body);
    chatCol.appendChild(m);
    scrollBottom();
    return { wrap: m, p };
  }

  function addError() {
    const m = document.createElement("div");
    m.className = "msg msg-user";
    m.style.alignItems = "center";
    const box = document.createElement("div");
    box.className = "err";
    const head = document.createElement("p");
    head.className = "e-head"; head.textContent = "Manager is currently busy!";
    const text = document.createElement("p");
    text.className = "e-text"; text.textContent = "Sorry for the inconvenience.";
    const retry = document.createElement("button");
    retry.className = "e-retry"; retry.textContent = "RETRY";
    retry.addEventListener("click", () => {
      retry.closest(".msg")?.remove();
      if (history.length && history[history.length - 1].role === "user") {
        const last = history[history.length - 1];
        generate(last.content);
      }
    });
    box.appendChild(head); box.appendChild(text); box.appendChild(retry);
    m.appendChild(box);
    chatCol.appendChild(m);
    scrollBottom();
  }

  /* ── processing facts rotation ───────────────────────────── */
  function startFacts() {
    facts.hidden = false;
    let idx = Math.floor(Math.random() * FACTS.length);
    factText.style.opacity = "1";
    factText.textContent = FACTS[idx];
    factTimer = setInterval(() => {
      factText.style.opacity = "0";
      setTimeout(() => {
        idx = (idx + 1) % FACTS.length;
        factText.textContent = FACTS[idx];
        factText.style.opacity = "1";
      }, 320);
    }, 2600);
  }
  function stopFacts() {
    clearInterval(factTimer); factTimer = null;
    facts.hidden = true;
  }

  /* ── backend call (spec contract + legacy fallback) ──────── */
  async function callChat(messages, onToken, signal) {
    try {
      const r = await fetch(BASE + "/api/gini/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages }),
        signal,
      });
      if (r.status === 404 || r.status === 405) throw new Error("no-contract");
      if (!r.ok) throw new Error("upstream");
      const ctype = r.headers.get("content-type") || "";
      if (ctype.includes("text/event-stream") && r.body && !reduced()) {
        const reader = r.body.getReader();
        const dec = new TextDecoder();
        let full = "";
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          const chunk = dec.decode(value, { stream: true });
          for (const line of chunk.split("\n")) {
            const t = line.startsWith("data:") ? line.slice(5).trim() : line.trim();
            if (!t || t === "[DONE]") continue;
            try {
              const j = JSON.parse(t);
              const piece = j.choices?.[0]?.delta?.content ?? j.content ?? j.token ?? "";
              if (piece) { full += piece; onToken(full); }
            } catch (e) { full += t; onToken(full); }
          }
        }
        return full;
      }
      const data = await r.json();
      return data.response ?? data.content ?? data.choices?.[0]?.message?.content ?? "";
    } catch (err) {
      if (err?.name === "AbortError") throw err;
      if (!isLocal) throw err;
      /* localhost static hosting — try the local backend legacy endpoint */
      const r = await fetch(BASE + "/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: messages[messages.length - 1].content, user_id: "web", session_id: null }),
        signal,
      });
      if (!r.ok) throw new Error("legacy failed");
      const data = await r.json();
      return data.response ?? "";
    }
  }

  /* ── generate ────────────────────────────────────────────── */
  async function generate(text) {
    if (generating) return;
    generating = true;
    setStatus.textContent = "Thinking";
    addUser(text);
    history.push({ role: "user", content: text });

    /* switch to conversation view if this is the first message */
    if (!conversation.hidden === false) {}
    if (welcome && !welcome.classList.contains("gone")) {
      welcome.classList.add("gone");
      setTimeout(() => { welcome.hidden = true; conversation.hidden = false; }, 380);
    }

    const g = addGini();
    startFacts();

    aborter = new AbortController();
    let streamed = false;
    try {
      const reply = await callChat(history.slice(-14), (full) => {
        if (!streamed) { streamed = true; stopFacts(); setStatus.textContent = "Responding"; }
        g.p.textContent = full;
        if (!reduced()) scrollBottom();
      }, aborter.signal);

      stopFacts();
      g.p.innerHTML = md(reply);
      g.wrap.classList.remove("streaming");
      history.push({ role: "assistant", content: reply });
      setStatus.textContent = "Ready";
    } catch (err) {
      stopFacts();
      g.wrap.remove();
      if (err?.name === "AbortError") {
        setStatus.textContent = "Stopped";
      } else {
        setStatus.textContent = "Offline";
        addError();
      }
    } finally {
      generating = false;
      aborter = null;
      updateSend();
      scrollBottom();
    }
  }

  /* ── send / stop ─────────────────────────────────────────── */
  function activeInput() {
    return conversation.hidden ? $("input") : $("input2");
  }
  function activeSend() {
    return conversation.hidden ? $("sendBtn") : $("sendBtn2");
  }

  function handleSend() {
    const inp = activeInput();
    if (!inp) return;
    const text = inp.value.trim();
    if (generating) {                       /* send button acts as STOP */
      aborter?.abort();
      return;
    }
    if (!text) return;
    inp.value = "";
    if (!conversation.hidden) autogrow(inp);
    generate(text);
  }

  function updateSend() {
    const inp = activeInput(), btn = activeSend();
    if (!inp || !btn) return;
    btn.disabled = !generating && inp.value.trim() === "";
    btn.classList.toggle("stopping", generating);
    btn.setAttribute("aria-label", generating ? "Stop" : "Send");
  }

  function autogrow(t) {
    t.style.height = "auto";
    t.style.height = Math.min(t.scrollHeight, 180) + "px";
  }

  /* ── wiring ──────────────────────────────────────────────── */
  function bind(pairIdx) {
    const inp = pairIdx === 1 ? $("input") : $("input2");
    const btn = pairIdx === 1 ? $("sendBtn") : $("sendBtn2");
    inp.addEventListener("input", () => { autogrow(inp); updateSend(); });
    inp.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); }
    });
    btn.addEventListener("click", handleSend);
  }
  bind(1); bind(2);

  /* explore vidya → homepage */
  $("exploreVidya").addEventListener("click", () => {
    try { sessionStorage.setItem("vidya-return", "1"); } catch (e) {}
    window.location.href = "../index.html";
  });

  /* settings */
  settingsBtn.addEventListener("click", () => {
    const open = !settingsPop.hidden;
    settingsPop.hidden = open;
    settingsBtn.setAttribute("aria-expanded", String(!open));
  });
  document.addEventListener("click", (e) => {
    if (!settingsPop.hidden && !settingsPop.contains(e.target) && e.target !== settingsBtn) {
      settingsPop.hidden = true;
      settingsBtn.setAttribute("aria-expanded", "false");
    }
  });
  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault(); settingsBtn.click();
    }
    if (e.key === "Escape") {
      settingsPop.hidden = true;
      if (generating) aborter?.abort();
    }
  });
  $("newConversation").addEventListener("click", () => {
    aborter?.abort();
    history = []; generating = false;
    chatCol.innerHTML = "";
    conversation.hidden = true;
    welcome.hidden = false;
    welcome.classList.remove("gone");
    const i = $("input"); if (i) { i.value = ""; autogrow(i); }
    setStatus.textContent = "Ready";
    settingsPop.hidden = true;
  });

  /* keyboard-safe composer on mobile */
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", () => {
      document.body.style.height = window.visualViewport.height + "px";
      scrollBottom();
    });
  }

  /* prefill from VIDYA × SPACE */
  try {
    const pre = sessionStorage.getItem("vidya-gini-prompt");
    sessionStorage.removeItem("vidya-gini-prompt");
    if (pre) setTimeout(() => { const i = $("input"); if (i) { i.value = pre; i.focus(); updateSend(); } }, 650);
  } catch (e) {}

  updateSend();
})();
