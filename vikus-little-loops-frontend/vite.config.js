import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  // Lets scripts/prerender.mjs find each page's own file.
  build: { manifest: "manifest.json" },
  server: {
    port: 5173,
    open: true,
  },
});
