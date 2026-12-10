import { resolve } from "node:path";
import { defineConfig } from "vite";

// Two pages: the songbook (/) and the Magenta page (/magenta/).
export default defineConfig({
  // The Magenta page imports Magenta and TensorFlow.js (which Magenta runs on) separately.
  // Pre-bundling them together keeps one copy of TensorFlow.js between them.
  optimizeDeps: {
    include: ["@magenta/music/esm/music_vae.js", "@tensorflow/tfjs"],
  },
  build: {
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, "index.html"),
        magenta: resolve(import.meta.dirname, "magenta/index.html"),
      },
    },
  },
});
