import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // ローカル開発では /api を Lambda の開発サーバーへ中継する
    proxy: {
      "/api": { target: "http://localhost:8787", changeOrigin: true },
    },
  },
});
