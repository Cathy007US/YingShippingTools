#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/runtime/bol-generator-local"
ZIP="$ROOT/runtime/bol-generator-local.zip"

echo "1/5 构建前端与后端..."
npm --prefix "$ROOT" run build

echo "2/5 准备本地运行包目录..."
rm -rf "$OUT"
mkdir -p "$OUT/backend" "$OUT/frontend" "$OUT/samples"
cp -R "$ROOT/backend/dist" "$OUT/backend/dist"
cp "$ROOT/backend/package.json" "$OUT/backend/package.json"
cp "$ROOT/backend/package-lock.json" "$OUT/backend/package-lock.json"
mkdir -p "$OUT/backend/templates"
cp "$ROOT/backend/templates/BOL_template.pdf" "$OUT/backend/templates/BOL_template.pdf"
cp -R "$ROOT/frontend/dist" "$OUT/frontend/dist"
if [ -f "$ROOT/samples/arrival_notice_sample.pdf" ]; then
  cp "$ROOT/samples/arrival_notice_sample.pdf" "$OUT/samples/arrival_notice_sample.pdf"
fi

cat > "$OUT/backend/.env" <<'EOF'
PORT=5174
CORS_ORIGIN=http://localhost:5174
BOL_TEMPLATE_PATH=templates/BOL_template.pdf
EOF

cat > "$OUT/start.sh" <<'EOF'
#!/usr/bin/env bash
set -euo pipefail
DIR="$(cd "$(dirname "$0")" && pwd)"
PORT="${PORT:-5174}"
URL="http://localhost:${PORT}"

echo "生成 BOL · 本地版"
echo "打开：$URL"
echo "停止：按 Ctrl+C"

if [ "${NO_OPEN:-0}" != "1" ]; then
  case "$(uname -s)" in
    Darwin) (sleep 1; open "$URL" >/dev/null 2>&1 || true) & ;;
    Linux) (sleep 1; xdg-open "$URL" >/dev/null 2>&1 || true) & ;;
  esac
fi

cd "$DIR/backend"
export PORT
export CORS_ORIGIN="http://localhost:${PORT}"
export BOL_TEMPLATE_PATH="templates/BOL_template.pdf"
exec node dist/index.js
EOF

cp "$OUT/start.sh" "$OUT/start.command"
chmod +x "$OUT/start.sh" "$OUT/start.command"

cat > "$OUT/start.bat" <<'EOF'
@echo off
chcp 65001 >nul
cd /d "%~dp0"
if "%PORT%"=="" set PORT=5174
start "" http://localhost:%PORT%
cd /d "%~dp0backend"
set CORS_ORIGIN=http://localhost:%PORT%
set BOL_TEMPLATE_PATH=templates\BOL_template.pdf
node dist\index.js
pause
EOF

cat > "$OUT/README.txt" <<'EOF'
生成 BOL · 本地运行包
====================

启动方式
- macOS：双击 start.command；或在终端运行 ./start.sh
- Linux：终端运行 ./start.sh
- Windows：双击 start.bat

浏览器会自动打开 http://localhost:5174；如果没有自动打开，请手动访问。
停止服务：在运行窗口按 Ctrl+C。

修改端口（端口被占用时）
- macOS / Linux：PORT=5180 ./start.sh
- Windows：先执行 set PORT=5180，再双击 start.bat

说明
- 本包已包含后端生产依赖，不需要 npm install。
- 本机仍需安装 Node.js 18 或更高版本。
- 前端页面与 API 由同一个服务提供，不需要同时启动两个进程。
- BOL 模板位于 backend/templates/BOL_template.pdf，可直接替换。
- samples/arrival_notice_sample.pdf 可用于测试「一键生成」。
EOF

echo "3/5 安装生产依赖（仅 backend）..."
npm --prefix "$OUT/backend" ci --omit=dev --no-audit --no-fund

echo "4/5 生成 zip 包..."
rm -f "$ZIP"
if command -v ditto >/dev/null 2>&1; then
  ditto -c -k --sequesterRsrc --keepParent "$OUT" "$ZIP"
elif command -v zip >/dev/null 2>&1; then
  (cd "$ROOT/runtime" && zip -qr "$(basename "$ZIP")" "$(basename "$OUT")")
else
  echo "未找到 ditto / zip，跳过 zip 生成；文件夹仍可直接使用。"
fi

echo "5/5 完成。"
echo "运行目录：$OUT"
if [ -f "$ZIP" ]; then
  echo "压缩包：$ZIP"
fi
echo "启动：cd \"$OUT\" && ./start.command"
