import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

const API_PORTS: Record<string, number> = { demo: 8788, bean: 8789 };

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd());
  const app = env.VITE_APP ?? "demo";
  const apiPort = Number(process.env.API_PORT) || API_PORTS[app] || 8788;
  return {
    plugins: [react()],
    server: {
      port: Number(process.env.WEB_PORT) || 5173,
      strictPort: true,
      host: true,
      proxy: { "/api": `http://localhost:${apiPort}` },
    },
    build: { outDir: `dist/${app}`, emptyOutDir: true },
  };
});
