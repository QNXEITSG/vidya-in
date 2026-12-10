import nextCoreWebVitals from "eslint-config-next/core-web-vitals";

const eslintConfig = [
  ...nextCoreWebVitals,
  {
    rules: {
      // Explicit hooks, accessibility, and import hygiene (J2)
      "no-console": ["error", { allow: ["warn", "error"] }],
      "sort-imports": ["warn", { ignoreCase: true, ignoreDeclarationSort: true }],
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "warn",
      // Disable React 19 Compiler experimental rules (app runs React 18.3 + Three.js R3F)
      "react-hooks/set-state-in-effect": "off",
      "react-hooks/purity": "off",
      "react-hooks/refs": "off",
      "react-hooks/immutability": "off",
    },
  },
  {
    ignores: [
      ".next/**",
      "node_modules/**",
      "coverage/**",
      "playwright-report/**",
      "test-results/**",
      "public/sw.js",
      "scripts/**",
    ],
  },
];

export default eslintConfig;
