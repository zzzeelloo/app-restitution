import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    // Même raccourci que dans tsconfig.json : `@/lib/...` pointe vers `src/lib/...`.
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    // Les tests portent sur la logique pure (pas d'écran) : l'environnement Node suffit.
    environment: "node",
    include: ["src/**/*.test.ts"],
  },
});
