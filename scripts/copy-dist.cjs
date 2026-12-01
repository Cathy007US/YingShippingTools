/**
 * 把 frontend/dist 复制到项目根目录的 dist/。
 * 这样 npm run build 后，dist/index.html 就是标准 Vite 静态产物。
 */
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const src = path.join(root, "frontend", "dist");
const dest = path.join(root, "dist");

if (!fs.existsSync(path.join(src, "index.html"))) {
  throw new Error("frontend/dist/index.html 不存在，请先构建前端。");
}

fs.rmSync(dest, { recursive: true, force: true });
fs.mkdirSync(dest, { recursive: true });
fs.cpSync(src, dest, { recursive: true });

console.log(`静态产物已生成：${path.join(dest, "index.html")}`);
