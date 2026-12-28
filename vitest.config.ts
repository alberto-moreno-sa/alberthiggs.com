import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

/**
 * Unit tests for the pure modules only — tile generation, wireframe geometry,
 * camera maths. Kept apart from vite.config.ts because that one boots the
 * Cloudflare Workers environment and the TanStack Start plugin, neither of
 * which has any business running under a test.
 */
export default defineConfig({
  resolve: {
    alias: { "~": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
  },
});
