/**
 * 零依赖静态文件服务器，用于直接运行 dist/index.html。
 * 用法：node static-server.cjs [目录] [端口]
 */
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const dir = path.resolve(process.argv[2] || __dirname);
const port = Number(process.argv[3] || 8080);

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".json": "application/json; charset=utf-8",
  ".pdf": "application/pdf",
};

const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent((req.url || "/").split("?")[0]);
  let filePath = path.join(dir, urlPath);
  if (!filePath.startsWith(dir)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }
  if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
    filePath = path.join(filePath, "index.html");
  }
  if (!fs.existsSync(filePath)) {
    // SPA 回退
    const fallback = path.join(dir, "index.html");
    if (fs.existsSync(fallback)) {
      filePath = fallback;
    } else {
      res.writeHead(404);
      res.end("Not found");
      return;
    }
  }
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, {
    "Content-Type": MIME[ext] || "application/octet-stream",
    "Cache-Control": "no-cache",
  });
  fs.createReadStream(filePath).pipe(res);
});

server.listen(port, () => {
  console.log(`dist 静态站点已启动：http://localhost:${port}`);
});
