/**
 * 准备 Electron 打包用的最小应用资源目录 electron/app。
 * 结构：
 *   electron/app/backend/{dist,templates,node_modules,package.json}
 *   electron/app/frontend/dist
 * 后端 node_modules 只安装生产依赖，避免把 tsx/typescript 等 dev 依赖打进安装包。
 */
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");

const projectRoot = path.join(__dirname, "..");
const appDir = path.join(__dirname, "app");
const backendSrc = path.join(projectRoot, "backend");
const frontendDist = path.join(projectRoot, "frontend", "dist");

function rm(dir) {
  fs.rmSync(dir, { recursive: true, force: true });
}
function copyDir(src, dest) {
  fs.cpSync(src, dest, { recursive: true });
}

function main() {
  // 0. 前置校验：确保前后端已构建
  if (!fs.existsSync(path.join(backendSrc, "dist", "index.js"))) {
    throw new Error("后端未构建，请先运行 npm run build");
  }
  if (!fs.existsSync(path.join(frontendDist, "index.html"))) {
    throw new Error("前端未构建，请先运行 npm run build");
  }

  // 1. 清空目标
  rm(appDir);
  const appBackend = path.join(appDir, "backend");
  const appFrontend = path.join(appDir, "frontend");
  fs.mkdirSync(appBackend, { recursive: true });
  fs.mkdirSync(appFrontend, { recursive: true });

  // 2. 拷贝后端编译产物 + 模板 + package.json
  copyDir(path.join(backendSrc, "dist"), path.join(appBackend, "dist"));
  copyDir(path.join(backendSrc, "templates"), path.join(appBackend, "templates"));
  fs.copyFileSync(path.join(backendSrc, "package.json"), path.join(appBackend, "package.json"));

  // 3. 拷贝前端构建产物（含 logo/bg/history 图片）
  copyDir(frontendDist, path.join(appFrontend, "dist"));

  // 4. 安装后端生产依赖
  console.log("安装后端生产依赖...");
  const npmCmd = process.platform === "win32" ? "npm.cmd" : "npm";
  execFileSync(npmCmd, ["install", "--omit=dev", "--no-audit", "--no-fund"], {
    cwd: appBackend,
    stdio: "inherit",
    shell: process.platform === "win32",
  });

  // 5. 写入 .env（仅保留运行所需，端口由主进程注入）
  fs.writeFileSync(
    path.join(appBackend, ".env"),
    "NODE_ENV=production\nBOL_TEMPLATE_PATH=templates/BOL_template.pdf\n",
    "utf-8"
  );

  console.log("应用资源准备完成：" + appDir);
}

main();
