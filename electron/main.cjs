/**
 * Electron 主进程
 * ------------------------------------------------------------------
 * 启动时拉起内嵌的 Express 后端（复用项目已有的 backend/dist），随后
 * 创建 BrowserWindow 加载 http://127.0.0.1:<port>。用户机器无需安装 Node。
 */
const { app, BrowserWindow, dialog, shell } = require("electron");
const { spawn } = require("node:child_process");
const net = require("node:net");
const path = require("node:path");
const fs = require("node:fs");

let backendProcess = null;
let mainWindow = null;
let serverPort = null;

/** 打包后资源根目录；开发态回退到项目根 */
function getResourceRoot() {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, "app");
  }
  return path.join(__dirname, "..");
}

/** 找一个空闲端口 */
function getFreePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.unref();
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      const port = address && typeof address === "object" ? address.port : 0;
      server.close(() => resolve(port));
    });
  });
}

/** 等待后端健康检查通过 */
async function waitForServer(port, timeoutMs = 15000) {
  const url = `http://127.0.0.1:${port}/api/health`;
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return true;
    } catch {
      // 尚未就绪
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  return false;
}

/** 启动 Express 后端子进程 */
function startBackend(root, port) {
  const backendDir = path.join(root, "backend");
  const entry = path.join(backendDir, "dist", "index.js");

  if (!fs.existsSync(entry)) {
    throw new Error(`后端入口不存在：${entry}`);
  }

  // ELECTRON_RUN_AS_NODE=1 让 Electron 可执行文件作为纯 Node 运行，
  // 这样用户机器无需安装 Node.js 即可运行后端服务。
  const env = {
    ...process.env,
    ELECTRON_RUN_AS_NODE: "1",
    NODE_ENV: "production",
    PORT: String(port),
    CORS_ORIGIN: `http://127.0.0.1:${port}`,
    LOGIN_DB_PATH: path.join(app.getPath("userData"), "logins.json"),
  };

  backendProcess = spawn(process.execPath, [entry], {
    env,
    cwd: backendDir,
    stdio: ["ignore", "pipe", "pipe"],
  });

  backendProcess.stdout?.on("data", (data) => {
    process.stdout.write(`[backend] ${data.toString()}`);
  });
  backendProcess.stderr?.on("data", (data) => {
    process.stderr.write(`[backend:err] ${data.toString()}`);
  });
  backendProcess.on("exit", (code) => {
    process.stdout.write(`[backend] exited with code ${code}\n`);
  });
}

function createWindow(port) {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 700,
    show: false,
    autoHideMenuBar: true,
    title: "Tools-Ying International Transportation",
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindow.loadURL(`http://127.0.0.1:${port}`);

  // 外链用系统浏览器打开
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: "deny" };
  });

  mainWindow.once("ready-to-show", () => {
    mainWindow.show();
  });
  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

async function bootstrap() {
  try {
    serverPort = await getFreePort();
    const root = getResourceRoot();
    startBackend(root, serverPort);

    const ready = await waitForServer(serverPort);
    if (!ready) {
      throw new Error("后端服务启动超时");
    }
    createWindow(serverPort);
  } catch (error) {
    console.error(error);
    dialog.showErrorBox("启动失败", String(error && error.message ? error.message : error));
    app.quit();
  }
}

app.whenReady().then(bootstrap);

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0 && serverPort) {
    createWindow(serverPort);
  }
});

app.on("before-quit", () => {
  if (backendProcess && !backendProcess.killed) {
    backendProcess.kill("SIGTERM");
    backendProcess = null;
  }
});
