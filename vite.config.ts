import { defineConfig, loadEnv } from "vite";
import vue from "@vitejs/plugin-vue";
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  return {
    plugins: [vue()],
    optimizeDeps: { include: ["maplibre-gl"] },
    server: {
      port: 5173,
      watch: {
        ignored: [
          "**/playwright-report/**",
          "**/test-results/**",
          "**/screenshots/**",
        ],
      },
      proxy: {
        "/api": {
          target: env.API_PROXY_TARGET || "http://127.0.0.1:8000",
          changeOrigin: true,
        },
      },
    },
  };
});
