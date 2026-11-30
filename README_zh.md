# 生成 BOL · 物流 PDF 信息提取与 BOL 生成

[English](README.md) | 简体中文

> 默认文档为英文版 `README.md`，本文件是中文版。

从物流 PDF（如到货通知）中提取指定信息，填入可编辑文本框，再套用 BOL 模板生成新的 PDF，支持预览与下载。

## 功能

- **一键生成**：上传源 PDF，自动提取 Container / B/L / TYPE / WEIGHT / SHIPPER / CONSIGNEE / QTY，结果写入 textarea，可直接修改或补充。
- **手动输入**：不上传文件，直接按 `字段名: 内容` 填写 BOL 信息。
- **导入 BOL 信息**：点击后显示「导入中....」，成功后提示「完成」并关闭编辑框，右上角「预览」「下载」由灰色变为高亮。
- **预览与下载**：PDF 在同一页面内预览；预览弹窗右下角可「重新编辑」或「下载」。
- **CN/EN 切换**：右上角可切换中英文界面，**默认英文**；选择会保存在本地。也可用 `?lang=cn` / `?lang=en` 直接指定语言。
- **超大屏适配**：登录页与登录后内容区最大宽度 1800px 并居中显示。

## 字段映射

textarea 里的标签一律使用 BOL 模板标题；只有当源 PDF 中的标题与模板标题不同时，才用 `模板标题(PDF标题):` 在括号里补充说明（例如源 PDF 的 TYPE 对应模板的 DESCRIPTION）：

| textarea 标签 | 内部字段 | BOL 模板位置 |
| --- | --- | --- |
| `Date:` | DATE | 左上角 Date（默认当天，格式 MM/DD/YYYY） |
| `SHIP FROM(SHIPPER):` | SHIPPER | SHIP FROM / Address |
| `SHIP TO(CONSIGNEE):` | CONSIGNEE | SHIP TO 公司名行 |
| `SHIP TO ADDRESS:` | ADDRESS | SHIP TO 地址行（公司名之后到 zipcode 结尾，自动过滤 TEL/FAX/单号等噪音） |
| `B/L #:` | B/L | B/L # |
| `Container No.:` | Container | Container #、表格 Container No. |
| `DESCRIPTION(TYPE):` | TYPE | 表格 DESCRIPTION |
| `QTY:` | QTY | 表格 QTY |
| `WEIGHT/GW (KGS):` | WEIGHT | 表格 WEIGHT/GW (KGS) |

SHIP TO 区块：当 CONSIGNEE 内容包含 `INC` / `INCORPORATED` 关键字时，生成 `Company: <公司名>`（12pt 常规字体，与 SHIP FROM 的 Address 一致）+ `Address: <地址>`（14pt 加粗，过长自动折成两行）；否则把公司名与地址合并为一行 `Address:`，避免重复的地址标签。

带括号的旧写法（如 `Date(DATE):` `Container No.(Container):` `DATE:` `TYPE:` `SHIPPER:` `WEIGHT/GW (KGS)(WEIGHT):` 等）仍然兼容，可继续手工使用。

textarea 支持换行分隔，也兼容 `Container:ZXJU0946143,B/L:ONEYTAOGQ4013900` 这类逗号分隔写法；值内部包含逗号（如 `CO.,LTD.`）不会被截断。

日期可在编辑弹窗的日期选择器中修改，也可直接编辑 `Date:` 行（`11/28/2026` 或 `2026-11-28` 均可），生成时统一按 MM/DD/YYYY 写入 PDF。

若源 PDF 含多组 Container No. / TYPE，编辑弹窗会列出全部候选（按柜号去重），点击任意一组即可把它的 TYPE / QTY / WEIGHT 填入 textarea，再据此生成 BOL。

下载文件名格式为 `BOL_箱号_日期.pdf`，日期取 textarea 中的 Date 字段并转为 `YYYYMMDD`（如 `BOL_ZXJU0946143_20261130.pdf`）；箱号缺失时用 `generated` 占位。

## 技术栈

- 前端：Vite + React 18 + TypeScript + Tailwind CSS v4
- 后端：Node.js + Express + TypeScript + Multer（上传）、pdf.js（文本提取）、pdf-lib（模板填充）
- 无需数据库；上传文件只在内存中处理，不落盘

## 目录

```
YingShippingTools/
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
├── README.md     # 英文版（默认）
└── README_zh.md  # 中文版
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
| POST | `/api/bol/extract` | multipart `file`：上传 PDF，返回 `{ text, fields, containers, pageCount, fileName }`；`containers` 为按柜号去重的 Container/TYPE 候选列表 |
| POST | `/api/bol/generate` | JSON `{ content }`：返回生成的 BOL PDF 二进制流 |

## 模板与字段位置

默认模板为 `backend/templates/BOL_template.pdf`。如需换成自己的 BOL 模板，替换该文件即可；若版式与当前模板不同，需要调整 `backend/src/services/bolPdf.ts` 中的覆盖区域坐标（以 PDF 左下角为原点，单位 pt）。可通过环境变量 `BOL_TEMPLATE_PATH` 指定其他路径（相对 `backend/`）。

当前模板使用 Helvetica 字体，适合英文/数字内容；中文内容建议先在 textarea 中转成英文或拼音后再导入。

## 桌面应用（Electron）

最新版 Windows 安装包位于 `dist-electron-1800/Ying Tools Setup 1.0.0.exe`，双击安装即可使用（无需安装 Node.js）。免安装版在 `dist-electron-1800/win-unpacked/`，运行其中的 `Ying Tools.exe` 即可。登录账号/密码均为 `admin`。

注意：旧的 `dist-electron/` 目录是上一版安装包；最新版包含 1800px 内容区居中布局，请使用 `dist-electron-1800/`。macOS 安装包无法在 Windows 上交叉构建，需在 Mac 上按下方脚本生成。

### 从源码自行构建

```bash
# 安装依赖（首次）
npm install

# Windows 安装包（在 Windows 上运行）
npm run electron:win

# macOS 安装包（必须在 macOS 上运行；electron-builder 不支持跨平台构建 Mac 包）
chmod +x scripts/build-electron.sh
./scripts/build-electron.sh mac
# 或：npm run electron:mac

# 开发模式启动桌面应用
npm run electron:dev
```

产物默认输出到 `release/` 目录。构建流程：先编译前后端 → `electron/prepare-app.cjs` 生成仅含生产依赖的最小资源目录 `electron/app/` → electron-builder 打包。主进程（`electron/main.cjs`）会启动内嵌的 Express 后端（复用 `backend/dist`），窗口加载本地服务，用户机器无需任何运行时环境。

登录记录保存在系统用户目录（`Windows: %APPDATA%/ying-tools/logins.json`、`macOS: ~/Library/Application Support/ying-tools/logins.json`），只保留最近 3 条。

## 部署

见 [deploy/README.md](deploy/README.md)。
