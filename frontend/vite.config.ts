import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// In Docker il backend è raggiungibile come "http://backend:8000"
// (impostato via VITE_API_PROXY); in locale resta 127.0.0.1:8000.
const apiTarget = process.env.VITE_API_PROXY || "http://127.0.0.1:8000";

export default defineConfig({
  plugins: [react()],
  base: "./",
  server: {
    port: 5173,
    proxy: {
      // Le chiamate /api vengono inoltrate al backend FastAPI
      "/api": apiTarget,
    },
  },
  build: {
    outDir: "dist",
  },
});
