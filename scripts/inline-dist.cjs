/**
 * 把 dist 构建产物内联为单个自包含的 index.html。
 * 目的：双击以 file:// 打开时也能直接显示页面，不受浏览器对
 * file:// 外部 ES module 的 CORS 限制。
 *
 * 处理内容：
 *   1. JS / CSS 内联到 HTML
 *   2. 图片（bg.png / history.png / logo.jpg）转成 base64 data URI
 */
const fs = require("node:fs");
const path = require("node:path");

const distDir = path.join(__dirname, "..", "dist");
const htmlPath = path.join(distDir, "index.html");

let html = fs.readFileSync(htmlPath, "utf-8");

const jsMatch = html.match(/src="\.\/assets\/([^"]+\.js)"/);
const cssMatch = html.match(/href="\.\/assets\/([^"]+\.css)"/);
if (!jsMatch || !cssMatch) {
  throw new Error("index.html 中未找到构建产物引用，请先运行 vite build。");
}

let js = fs.readFileSync(path.join(distDir, "assets", jsMatch[1]), "utf-8");
const css = fs.readFileSync(path.join(distDir, "assets", cssMatch[1]), "utf-8");

const images = [
  { file: "bg.png", ref: "/bg.png", mime: "image/png" },
  { file: "history.png", ref: "/history.png", mime: "image/png" },
  { file: "logo.jpg", ref: "/logo.jpg", mime: "image/jpeg" },
];

for (const image of images) {
  const imagePath = path.join(distDir, image.file);
  if (!fs.existsSync(imagePath)) continue;
  const dataUri = `data:${image.mime};base64,${fs.readFileSync(imagePath).toString("base64")}`;
  for (const quote of ['"', "'"]) {
    js = js.split(`${quote}${image.ref}${quote}`).join(`${quote}${dataUri}${quote}`);
  }
}

// 防止内联脚本内容意外闭合 script 标签
const safeJs = js.replace(/<\/script>/gi, "<\\/script>");

// 使用函数形式替换，避免 JS 内容中的 $& / $' 等被当作替换模式解释
html = html.replace(
  /<script[^>]*src="\.\/assets\/[^"]+\.js"[^>]*><\/script>/,
  () => `<script type="module">${safeJs}</script>`
);
html = html.replace(
  /<link[^>]*href="\.\/assets\/[^"]+\.css"[^>]*>/,
  () => `<style>${css}</style>`
);

fs.writeFileSync(htmlPath, html, "utf-8");
console.log(`已生成自包含单文件：${htmlPath} (${(Buffer.byteLength(html) / 1024 / 1024).toFixed(2)} MB)`);
