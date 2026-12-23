import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const path = (relative) => fileURLToPath(new URL(relative, import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@": path("./src"),
      // Ce paquet lève une erreur hors du serveur de Next : inutile dans les tests.
      "server-only": path("./tests/helpers/empty.js"),
    },
  },
  test: {
    include: ["tests/**/*.test.js"],
    // Base de test préparée une fois, puis copiée par chaque suite RLS (PGlite).
    globalSetup: ["./tests/helpers/snapshot.js"],
    hookTimeout: 60_000,
    testTimeout: 20_000,
  },
});
