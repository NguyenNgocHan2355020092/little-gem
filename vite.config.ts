import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  base: "/",
  server: {
    allowedHosts: ["terminal.local"],
    proxy: {
      "/api": {
        target: "http://localhost:3000",
        configure(proxy) {
          proxy.on("error", (_error, _request, response) => {
            if ("writeHead" in response && !response.headersSent) {
              response.writeHead(503, { "Content-Type": "application/json; charset=utf-8" });
              response.end(JSON.stringify({ message: "Không kết nối được máy chủ cửa hàng. Vui lòng thử lại sau.", code: "API_UNAVAILABLE" }));
            }
          });
        },
      },
      "/uploads": "http://localhost:3000",
    },
  },
});
