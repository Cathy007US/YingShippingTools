# 部署说明

1. 构建前端：`npm --prefix frontend run build`，产物在 `frontend/dist/`。
2. 构建后端：`npm --prefix backend run build`，产物在 `backend/dist/`；需同时保留 `backend/templates/BOL_template.pdf`。
3. 静态托管 `frontend/dist/`，并将 `/api` 反向代理到后端服务（默认 3004）。
4. 后端启动时可设置 `PORT`、`CORS_ORIGIN`、`BOL_TEMPLATE_PATH`，示例见 `backend/.env.example`。

后端只依赖 CPU 与内存，无数据库、无外部存储；PDF 在请求内处理，不写入磁盘。
