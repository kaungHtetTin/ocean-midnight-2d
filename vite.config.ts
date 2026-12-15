import { fileURLToPath, URL } from "node:url";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  const frontend = fileURLToPath(new URL("./frontend", import.meta.url));
  const env = loadEnv(mode, frontend, "");

  return {
    root: frontend,
    // Relative assets let PHP serve the same build at / or a XAMPP subdirectory.
    base: "./",
    plugins: [react()],
    server: {
      host: "127.0.0.1",
      port: 5173,
      strictPort: true,
      proxy: {
        "^/api(?:/|$)": {
          target: env.API_PROXY_TARGET || "http://127.0.0.1:8000",
          changeOrigin: true,
          // Keep PHP's session cookie on the frontend origin during development.
          cookieDomainRewrite: "",
          cookiePathRewrite: "/",
        },
      },
    },
    build: {
      outDir: process.env.MOBILE_WEB_DIR || fileURLToPath(new URL("./public/build", import.meta.url)),
      emptyOutDir: true,
      target: "es2022",
    },
  };
});
