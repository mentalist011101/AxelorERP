import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// En développement, /api part vers le serveur FastAPI (port 8090). En production, FastAPI sert ce build.
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, proxy: { "/api": "http://localhost:8090" } },
  build: { target: "es2020", sourcemap: false, chunkSizeWarningLimit: 300 },
});
