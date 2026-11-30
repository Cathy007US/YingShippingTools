# 部署说明

## 一键本地包（推荐）

在项目根目录执行：

```bash
npm run package:local
```

产物在 `runtime/bol-generator-local/`（目录）和 `runtime/bol-generator-local.zip`（压缩包）。
解压后 macOS 双击 `start.command`，Windows 双击 `start.bat`，浏览器访问 `http://localhost:5174`。

## 手动构建

1. 构建前端：`npm --prefix frontend run build`，产物在 `frontend/dist/`。
2. 构建后端：`npm --prefix backend run build`，产物在 `backend/dist/`；需同时保留 `backend/templates/BOL_template.pdf`。
3. 单端口启动：`PORT=5174 npm start`。后端会自动提供 `frontend/dist/` 静态页面，并把 `/api` 交给后端处理。
4. 若单独部署前端，可将 `frontend/dist/` 静态托管，并把 `/api` 反向代理到后端服务（默认 3004）。
5. 后端启动时可设置 `PORT`、`CORS_ORIGIN`、`BOL_TEMPLATE_PATH`，示例见 `backend/.env.example`。

后端只依赖 CPU 与内存，无数据库、无外部存储；PDF 在请求内处理，不写入磁盘。
