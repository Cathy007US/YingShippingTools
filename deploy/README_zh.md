# 部署说明

[English](README.md) | 简体中文

## Web 服务器部署包（推荐）

当前分支是纯 Web 版本，Electron 框架和桌面打包已移除。

在项目根目录执行：

```bash
npm run web:build
```

产物：

- `dist-web/`：可直接上传到服务器的目录
- `dist-web.zip`：便于上传的压缩包

包内只包含：

- `frontend/dist`：构建后的前端静态文件
- `backend/dist`：编译后的 Express API
- `backend/templates/BOL_template.pdf`：BOL 模板
- `backend/node_modules`：仅生产依赖
- 启动脚本和简短说明

不含 Electron 运行时、electron-builder 或桌面安装包。

### 在服务器运行

要求：Node.js 18 或更高版本。

Linux / macOS：

```bash
cd dist-web
PORT=5174 ./start.sh
```

Windows：

```bat
cd dist-web
start.bat
```

然后访问 `http://<服务器IP>:5174`。登录账号/密码：`admin` / `admin`。

### 配置

可修改 `dist-web/backend/.env`，或在启动前设置环境变量：

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `PORT` | `5174` | 监听端口 |
| `CORS_ORIGIN` | `http://localhost:5174` | 浏览器访问来源，生产环境请改成真实域名 |
| `BOL_TEMPLATE_PATH` | `templates/BOL_template.pdf` | 模板路径，相对 `backend/` |
| `LOGIN_DB_PATH` | `data/logins.json` | 登录记录文件，相对 `backend/` |
| `AUTH_USER` / `AUTH_PASSWORD` | `admin` / `admin` | 登录账号密码 |

公网部署建议用 Nginx / Caddy 做 HTTPS 反向代理，把请求转发到这个 Node 服务。后端已经在同一端口同时提供前端页面和 `/api`。

## 其他构建方式

只生成原始构建产物、不做部署包：

```bash
npm run build
```

- 前端静态站点：`dist/`，根目录直接有 `index.html`，可直接上传
- 同时保留 `frontend/dist/`
- 后端：`backend/dist/`（需同时保留 `backend/templates/BOL_template.pdf`）

开发模式：

```bash
./scripts/dev.sh
# 前端 http://localhost:5174
# 后端 http://localhost:3004
```

本项目无数据库、无外部 API，运行时不联网；PDF 只在内存中处理。
