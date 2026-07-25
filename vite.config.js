import { defineConfig } from "vite";

export default defineConfig({
  server: {
    port: 4173,
  },
  build: {
    target: "es2022",
  },
  test: {
    exclude: ["tests/e2e/**", "node_modules/**"],
  },
});
