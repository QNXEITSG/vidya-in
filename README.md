# VIDYA — Frontend

Monochrome editorial frontend for **VIDYA** — an evolving knowledge ecosystem with three experiences:

|  | Experience | Meaning |
|---|---|---|
| 01 | **VIDYA** | Knowledge System |
| 02 | **GINI** | General Intelligence Network Interface |
| 03 | **VIDYA × SPACE** | Beyond Earth |

Design language: quiet editorial composition. Monochrome (#000/#fff/#a0a0a0/#666), hairlines, large typography, negative space. Identity comes from typography and restraint — not color.

## Pages

- `index.html` — editorial home: hero, PROJECTS, GINI feature, philosophy
- `gini/index.html` — the GINI chat: conversation-first, minimal, monochrome
- `space.html` — VIDYA × SPACE: cinematic starfield, research sections, mission simulation, knowledge fragments, research trail, the Unknown

## Run locally

Any static server from this folder works:

```
perl serve.pl <this-folder> 8471     # zero-dependency option
# or
python -m http.server 8471
# or
npx serve .
```

Then open `http://localhost:8471/index.html`.

## GINI — how it connects

- The chat frontend talks to the VIDYA intelligence backend through `GINI_SERVICE` (see `gini/app.js`) — a thin abstraction over `gini/api.js`.
- Base URL is environment-driven: `localhost` → `http://localhost:8000`, otherwise the production backend on Render.
- **Temporary sessions only**: no login, no account, no permanent chat history, no localStorage persistence. Clearing a session erases the conversation.
- If the backend is offline, the UI says so honestly and keeps retrying — no fake status.

## Keyboard

- `ENTER` — send
- `SHIFT + ENTER` — new line
- `ESC` — stop generation / close overlays
- `CTRL/CMD + K` — command palette (new session, focus input, stop, copy last response, navigation)

## Notes

- Zero build step. Plain HTML/CSS/JS.
- Space page lazy-loads everything; the home page never initializes the starfield.
- Content lives in `js/data.js` (planets, knowledge fragments) — values are real-world approximate figures, labelled as such.
- Accessibility: semantic HTML, keyboard navigation, visible focus, `prefers-reduced-motion` respected — the page must look complete with animations disabled.

© 2026 VIDYA
