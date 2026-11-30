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
