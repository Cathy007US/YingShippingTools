/**
 * 构建纯 Web 服务器部署包（不含 Electron）。
 * 产物：
 *   dist-web/       可直接上传到服务器的目录
 *   dist-web.zip   便于上传的压缩包
 *
 * 使用：npm run web:build
 * 前提：npm run build 已完成（该 npm 脚本会先自动执行）。
 */
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");

const root = path.join(__dirname, "..");
const outDir = path.join(root, "dist-web");
const zipPath = path.join(root, "dist-web.zip");
const backendSrc = path.join(root, "backend");
const frontendDist = path.join(root, "frontend", "dist");

function clean(dir) {
  fs.rmSync(dir, { recursive: true, force: true });
}

function copy(src, dest) {
  fs.cpSync(src, dest, { recursive: true });
}

function write(file, content) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content, "utf-8");
}

function required(file) {
  if (!fs.existsSync(file)) {
    throw new Error(`缺少构建产物：${file}。请先运行 npm run build。`);
  }
}

function createZip() {
  if (process.platform === "win32") {
    const ps = [
      "-NoProfile",
      "-Command",
      `Compress-Archive -Path '${outDir}' -DestinationPath '${zipPath}' -Force`,
    ];
    execFileSync("powershell.exe", ps, { stdio: "inherit", shell: false });
  } else if (execFileSync("sh", ["-c", "command -v zip || true"], { encoding: "utf-8" }).trim()) {
    execFileSync("sh", ["-c", `cd '${root}' && zip -qr dist-web.zip dist-web`], { stdio: "inherit" });
  } else {
    console.log("未找到 zip 命令，跳过压缩包；dist-web/ 目录仍可直接使用。");
  }
}

function main() {
  required(path.join(backendSrc, "dist", "index.js"));
  required(path.join(backendSrc, "templates", "BOL_template.pdf"));
  required(path.join(frontendDist, "index.html"));

  console.log("1/5 准备 dist-web 目录...");
  clean(outDir);
  fs.mkdirSync(path.join(outDir, "backend"), { recursive: true });
  fs.mkdirSync(path.join(outDir, "frontend"), { recursive: true });

  copy(path.join(backendSrc, "dist"), path.join(outDir, "backend", "dist"));
  copy(path.join(backendSrc, "templates"), path.join(outDir, "backend", "templates"));
  copy(frontendDist, path.join(outDir, "frontend", "dist"));
  fs.mkdirSync(path.join(outDir, "samples"), { recursive: true });
  const sample = path.join(root, "samples", "arrival_notice_sample.pdf");
  if (fs.existsSync(sample)) {
    copy(sample, path.join(outDir, "samples", "arrival_notice_sample.pdf"));
  }

  console.log("2/5 生成仅含生产依赖的 backend/package.json...");
  const backendPkg = JSON.parse(fs.readFileSync(path.join(backendSrc, "package.json"), "utf-8"));
  const webPkg = {
    name: "ying-tools-web",
    version: backendPkg.version || "1.0.0",
    private: true,
    type: "module",
    scripts: { start: "node dist/index.js" },
    dependencies: backendPkg.dependencies,
  };
  write(path.join(outDir, "backend", "package.json"), JSON.stringify(webPkg, null, 2) + "\n");

  fs.mkdirSync(path.join(outDir, "backend", "data"), { recursive: true });
  write(
    path.join(outDir, "backend", ".env"),
    [
      "PORT=5174",
      "CORS_ORIGIN=http://localhost:5174",
      "BOL_TEMPLATE_PATH=templates/BOL_template.pdf",
      "LOGIN_DB_PATH=data/logins.json",
      "AUTH_USER=admin",
      "AUTH_PASSWORD=admin",
      "",
    ].join("\n")
  );

  console.log("3/5 安装后端生产依赖...");
  const npmCmd = process.platform === "win32" ? "npm.cmd" : "npm";
  execFileSync(npmCmd, ["install", "--omit=dev", "--no-audit", "--no-fund"], {
    cwd: path.join(outDir, "backend"),
    stdio: "inherit",
    shell: process.platform === "win32",
  });

  console.log("4/5 写入启动脚本与说明...");
  write(
    path.join(outDir, "start.sh"),
    `#!/usr/bin/env bash
set -euo pipefail
DIR="$(cd "$(dirname "$0")" && pwd)"
PORT="\${PORT:-5174}"
cd "$DIR/backend"
export PORT
export CORS_ORIGIN="\${CORS_ORIGIN:-http://localhost:\${PORT}}"
export BOL_TEMPLATE_PATH="templates/BOL_template.pdf"
export LOGIN_DB_PATH="\${LOGIN_DB_PATH:-data/logins.json}"
echo "Ying Tools Web running on http://0.0.0.0:\${PORT}"
exec node dist/index.js
`
  );
  fs.chmodSync(path.join(outDir, "start.sh"), 0o755);

  write(
    path.join(outDir, "start.bat"),
    `@echo off\r\nchcp 65001 >nul\r\ncd /d "%~dp0backend"\r\nif "%PORT%"=="" set PORT=5174\r\nif "%CORS_ORIGIN%"=="" set CORS_ORIGIN=http://localhost:%PORT%\r\nset BOL_TEMPLATE_PATH=templates\\BOL_template.pdf\r\nif "%LOGIN_DB_PATH%"=="" set LOGIN_DB_PATH=data\\logins.json\r\necho Ying Tools Web running on http://0.0.0.0:%PORT%\r\nnode dist\\index.js\r\n`
  );

  write(
    path.join(outDir, "README.md"),
    `# Ying Tools · Web deployment

This package is the web-only version. It contains no Electron code and no desktop installer.

## Run on a server

Requirements: Node.js 18 or newer.

Linux / macOS:

\`\`\`bash
cd dist-web
PORT=5174 ./start.sh
\`\`\`

Windows:

\`\`\`bat
cd dist-web
start.bat
\`\`\`

Then open \`http://<server-ip>:5174\`. Login: \`admin\` / \`admin\`.

## Configuration

Edit \`backend/.env\` or set environment variables before starting:

- \`PORT\` — listening port (default \`5174\`)
- \`CORS_ORIGIN\` — allowed browser origin (default \`http://localhost:5174\`)
- \`BOL_TEMPLATE_PATH\` — BOL template path, relative to \`backend/\`
- \`LOGIN_DB_PATH\` — login record file, relative to \`backend/\`
- \`AUTH_USER\` / \`AUTH_PASSWORD\` — login credentials

For a public server, set \`CORS_ORIGIN\` to your real domain, or terminate TLS with Nginx / Caddy and proxy to this Node service.

## Layout

- \`frontend/dist\` — built static site served by the backend
- \`backend/dist\` — compiled Express API
- \`backend/templates/BOL_template.pdf\` — editable BOL template
- \`backend/data/logins.json\` — login records (kept locally, max 3)

No database, no external API, no internet access required at runtime.
`
  );

  write(
    path.join(outDir, "README_zh.md"),
    `# Ying Tools · Web 部署包

这是纯 Web 版本，**不包含 Electron、桌面安装包或相关依赖**。

## 服务器运行

要求：Node.js 18 或更高版本。

Linux / macOS：

\`\`\`bash
cd dist-web
PORT=5174 ./start.sh
\`\`\`

Windows：

\`\`\`bat
cd dist-web
start.bat
\`\`\`

然后访问 \`http://<服务器IP>:5174\`。登录账号/密码：\`admin\` / \`admin\`。

## 配置

可修改 \`backend/.env\` 或在启动前设置环境变量：

- \`PORT\`：监听端口，默认 \`5174\`
- \`CORS_ORIGIN\`：浏览器访问来源，默认 \`http://localhost:5174\`
- \`BOL_TEMPLATE_PATH\`：BOL 模板路径，相对 \`backend/\`
- \`LOGIN_DB_PATH\`：登录记录文件，相对 \`backend/\`
- \`AUTH_USER\` / \`AUTH_PASSWORD\`：登录账号密码

公网部署时请把 \`CORS_ORIGIN\` 改成真实域名，或用 Nginx / Caddy 做 HTTPS 反向代理。

## 目录说明

- \`frontend/dist\`：前端静态文件，由后端直接提供
- \`backend/dist\`：编译后的 Express API
- \`backend/templates/BOL_template.pdf\`：可替换的 BOL 模板
- \`backend/data/logins.json\`：登录记录（最多保留 3 条）

无需数据库、无外部 API，运行时不联网。
`
  );

  console.log("5/5 生成压缩包...");
  if (fs.existsSync(zipPath)) fs.rmSync(zipPath, { force: true });
  createZip();

  console.log("完成：");
  console.log("  目录：" + outDir);
  if (fs.existsSync(zipPath)) console.log("  压缩包：" + zipPath);
}

main();
