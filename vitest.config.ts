import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

/** Apart from vite.config.ts, which boots the Workers environment. */
export default defineConfig({
  resolve: {
    alias: { "~": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts", "scripts/**/*.test.ts"],
  },
});
