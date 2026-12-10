import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL(".", import.meta.url)),
    },
  },
  test: {
    include: ["lib/**/*.test.ts", "components/**/*.test.tsx"],
    environment: "node",
    coverage: {
      provider: "v8",
      include: [
        "lib/calculator/engine.ts",
        "lib/calculator/syntax.ts",
        "lib/bioforge/sequences.ts",
        "lib/planner/generate.ts",
        "lib/type-in/filename.ts",
        "lib/metadata.ts",
        "lib/storage.ts",
        "lib/gini/offline-fallback.ts",
        "lib/gini/health.ts",
        "lib/gini/fast-tools.ts",
        "lib/gini/safe-markdown.ts",
        "lib/env.ts",
        "lib/contact-validation.ts",
      ],
      thresholds: {
        lines: 80,
      },
    },
  },
});
