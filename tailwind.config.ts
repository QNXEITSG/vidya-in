import type { Config } from "tailwindcss";

/**
 * VIDYA design tokens — every color is a CSS custom property reference
 * so the light/dark theme switch (data-theme on <html>) flows through
 * Tailwind classes with no JS re-render.
 */
const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.ts",
  ],
  theme: {
    extend: {
      colors: {
        bg: "var(--bg)",
        cream: "var(--cream)",
        surf2: "var(--surf2)",
        card: "var(--card)",
        sage: "var(--sage)",
        "sage-lt": "var(--sage-lt)",
        "sage-dk": "var(--sage-dk)",
        peach: "var(--peach)",
        teal: "var(--teal)",
        sand: "var(--sand)",
        saffron: "var(--saffron)",
        charcoal: "var(--charcoal)",
        "text-s": "var(--text-s)",
        disabled: "var(--disabled)",
        brdr: "var(--border)",
        white: "var(--white)",
        "hl-sage": "var(--hl-sage)",
        "hl-teal": "var(--hl-teal)",
        "hl-peach": "var(--hl-peach)",
        "hl-sand": "var(--hl-sand)",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "-apple-system", "Segoe UI", "sans-serif"],
        mono: ["ui-monospace", "SFMono-Regular", "Menlo", "Consolas", "monospace"],
      },
      maxWidth: {
        content: "1200px",
        prose: "680px",
      },
    },
  },
  plugins: [],
};

export default config;
