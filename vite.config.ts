import { defineConfig } from "vitest/config"

// https://vite.dev/config/
export default defineConfig({
  // Relative URLs so the build works from any subpath, e.g. GitHub Pages'
  // /<repo>/. Code must build public asset URLs from import.meta.env.BASE_URL.
  base: "./",
  server: {
    port: 8080,
    open: true,
  },
  build: {
    rollupOptions: {
      // The game, the scene sandbox for viewing features in isolation, the
      // Space Sweep game and its art gallery for choosing art variants.
      input: ["index.html", "sandbox.html", "vacuum.html", "art-gallery.html"],
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
    include: ["src/**/*.test.ts"],
    coverage: {
      provider: "v8",
      include: ["src/**/*.ts"],
      // Entry points only bootstrap the WebGL Application and DOM; logic
      // lives in modules that are tested.
      exclude: [
        "src/**/*.test.ts",
        "src/main.ts",
        "src/sandbox/main.ts",
        "src/vacuum/main.ts",
        "src/vacuum/art/gallery-main.ts",
        "src/vite-env.d.ts",
        // Shared test helpers, not game code.
        "src/testing/**",
      ],
      thresholds: { 100: true },
    },
  },
})
