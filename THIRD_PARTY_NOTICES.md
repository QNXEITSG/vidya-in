# Third-Party Notices & Open-Source Attributions

**VIDYA Frontend** (`Vidya-Inc/vidya-in`) uses open-source libraries under permissive and attribution-required licenses verified via `package-lock.json` (`npm audit --audit-level=high`: `0` vulnerabilities).

## Notable Third-Party Packages & Licenses

| Package | Role | License | Notice / Link |
| --- | --- | --- | --- |
| `next` | React full-stack framework | MIT | <https://github.com/vercel/next.js> |
| `react`, `react-dom` | UI library | MIT | <https://github.com/facebook/react> |
| `three`, `@react-three/fiber` | 3D graphics engine (VIDYA × SPACE) | MIT | <https://threejs.org/> |
| `gsap` | Scroll-driven animation timelines | GSAP Standard License | <https://gsap.com/standard-license/> |
| `framer-motion` | Shared motion helpers | MIT | <https://www.framer.com/motion/> |
| `lucide-react` | SVG icon set | ISC | <https://lucide.dev/> |
| `mathjs` | Numerical & symbolic expression parser | Apache-2.0 | <https://mathjs.org/> |
| `nerdamer` | Symbolic calculus & equation solver | MIT | <https://nerdamer.com/> |
| `tesseract.js` | Client-side browser OCR (`CALCULATOR` scan) | Apache-2.0 | <https://tesseract.projectnaptha.com/> |
| `tailwindcss` | Utility-first CSS framework | MIT | <https://tailwindcss.com/> |

### Dev / Build / Verification Tooling Notices

- **`lightningcss`** (Mozilla Public License 2.0 — transitive Next/Tailwind CSS transform binary): unmodified upstream binary used strictly at build time.
- **`axe-core` / `@axe-core/playwright`** (MPL-2.0): used strictly during local and CI accessibility testing.
- **`caniuse-lite`** (CC-BY-4.0): browser feature support data used strictly during CSS build tooling (`autoprefixer` / `browserslist`). Data © CanIUse contributors.

> **Repository License Status (Open Question):** No root `LICENSE` file has been selected for VIDYA source code yet. Pending confirmation by repository owner (`MIT`, `Apache-2.0`, or proprietary notice).
