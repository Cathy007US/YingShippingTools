import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const target = process.env.VITE_PROXY_TARGET ?? "http://localhost:3004";

export default defineConfig({
  // 相对路径：dist/index.html 可以放在服务器任意目录（含子路径）直接访问
  base: "./",
  // 让 PDF 模板和 pdf.js worker 内联为 data URI，双击 file:// 打开时也能加载
  build: {
    assetsInlineLimit: 4 * 1024 * 1024,
  },
  plugins: [react(), tailwindcss()],
  server: {
    port: 5174,
    host: true,
    proxy: {
      "/api": { target, changeOrigin: true },
    },
  },
});
