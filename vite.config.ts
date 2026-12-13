import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { readFileSync } from "node:fs";

const { LG_HTTPS_KEY, LG_HTTPS_CERT } = process.env;

export default defineConfig({
  plugins: [react()],
  base: "/",
  server: {
    https: LG_HTTPS_KEY && LG_HTTPS_CERT
      ? { key: readFileSync(LG_HTTPS_KEY), cert: readFileSync(LG_HTTPS_CERT) }
      : undefined,
    allowedHosts: ["terminal.local"],
    proxy: {
      // Preserve the browser host so the API can verify same-origin local requests
      // even when Vite moves to the next available port.
      "/api": { target: "http://localhost:3000", changeOrigin: false },
      "/uploads": "http://localhost:3000",
    },
  },
});
