# 生成 BOL · 物流 PDF 信息提取与 BOL 生成

从物流 PDF（如到货通知）中提取指定信息，填入可编辑文本框，再套用 BOL 模板生成新的 PDF，支持预览与下载。

## 功能

- **一键生成**：上传源 PDF，自动提取 Container / B/L / TYPE / WEIGHT / SHIPPER / CONSIGNEE / QTY，结果写入 textarea，可直接修改或补充。
- **手动输入**：不上传文件，直接按 `字段名: 内容` 填写 BOL 信息。
- **导入 BOL 信息**：点击后显示「导入中....」，成功后提示「完成」并关闭编辑框，右上角「预览」「下载」由灰色变为高亮。
- **预览与下载**：PDF 在同一页面内预览；预览弹窗右下角可「重新编辑」或「下载」。
- **CN/EN 切换**：右上角可切换中英文界面，**默认英文**；选择会保存在本地。也可用 `?lang=cn` / `?lang=en` 直接指定语言。

## 字段映射

| textarea 字段 | BOL 模板位置 |
| --- | --- |
| DATE | 左上角 Date（默认当天，格式 MM/DD/YYYY） |
| SHIPPER | SHIP FROM / Address |
| CONSIGNEE | SHIP TO / Company（可用 `SHIP TO ADDRESS:` 补充地址） |
| B/L | B/L # |
| Container | Container #、表格 Container No. |
| TYPE | 表格 DESCRIPTION |
| QTY | 表格 QTY |
| WEIGHT | 表格 WEIGHT/GW (KGS) |

textarea 支持换行分隔，也兼容 `Container:ZXJU0946143,B/L:ONEYTAOGQ4013900` 这类逗号分隔写法；值内部包含逗号（如 `CO.,LTD.`）不会被截断。

日期可在编辑弹窗的日期选择器中修改，也可直接编辑 `DATE:` 行（`11/28/2026` 或 `2026-11-28` 均可），生成时统一按 MM/DD/YYYY 写入 PDF。

## 技术栈

- 前端：Vite + React 18 + TypeScript + Tailwind CSS v4
- 后端：Node.js + Express + TypeScript + Multer（上传）、pdf.js（文本提取）、pdf-lib（模板填充）
- 无需数据库；上传文件只在内存中处理，不落盘

## 目录

```
NewFile/
├── frontend/     # 前端（Vite + React）
│   └── src/
│       ├── components/  # Layout, Modal, UploadDialog, EditorDialog, PreviewDialog
│       ├── pages/       # BolPage（主流程）
│       └── api.ts       # 前后端接口
├── backend/      # 后端（Express + TS）
│   ├── templates/BOL_template.pdf  # BOL 模板（可替换）
│   ├── uploads/      # 预留上传目录
│   └── src/
│       ├── routes/     # bol（extract / generate）
│       └── services/   # extract（PDF 解析）, bolPdf（模板填充）
├── database/     # 本项目无需数据库，见目录内说明
├── deploy/       # 部署说明
├── runtime/      # 构建产物目录（由脚本/构建命令生成）
├── samples/      # 示例源 PDF，可用于快速测试
├── scripts/      # dev.sh 一键启动
└── README.md
```

## 本地运行包（推荐给非开发使用）

在项目根目录执行：

```bash
npm run package:local
```

完成后会生成：

- `runtime/bol-generator-local/`：可直接运行的目录，已包含后端生产依赖。
- `runtime/bol-generator-local.zip`：可拷到其他电脑的压缩包。

使用方式：

- macOS：解压后双击 `start.command`（或终端执行 `./start.sh`）。
- Linux：终端执行 `./start.sh`。
- Windows：双击 `start.bat`。

浏览器会自动打开 `http://localhost:5174`。停止服务按 `Ctrl+C`。如果端口被占用，可用 `PORT=5180 ./start.sh` 更换端口。

本地包只需要 Node.js 18+，不需要再执行 `npm install`，也不需要同时启动前后端两个进程：后端会在同一个端口同时提供页面和 API。

## 本地开发

```bash
./scripts/dev.sh
# 前端 http://localhost:5174
# 后端 http://localhost:3004
```

也可用 `samples/arrival_notice_sample.pdf` 测试一键生成。

单独启动：

```bash
npm --prefix backend run dev
npm --prefix frontend run dev
```

构建检查：

```bash
npm run typecheck
npm run build
```

构建后也可用单端口生产模式启动（前端静态文件由后端提供）：

```bash
PORT=5174 npm start
# http://localhost:5174
```

## REST API

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/health` | 健康检查 |
| POST | `/api/bol/extract` | multipart `file`：上传 PDF，返回 `{ text, fields, pageCount, fileName }` |
| POST | `/api/bol/generate` | JSON `{ content }`：返回生成的 BOL PDF 二进制流 |

## 模板与字段位置

默认模板为 `backend/templates/BOL_template.pdf`。如需换成自己的 BOL 模板，替换该文件即可；若版式与当前模板不同，需要调整 `backend/src/services/bolPdf.ts` 中的覆盖区域坐标（以 PDF 左下角为原点，单位 pt）。可通过环境变量 `BOL_TEMPLATE_PATH` 指定其他路径（相对 `backend/`）。

当前模板使用 Helvetica 字体，适合英文/数字内容；中文内容建议先在 textarea 中转成英文或拼音后再导入。

## 部署

见 [deploy/README.md](deploy/README.md)。
