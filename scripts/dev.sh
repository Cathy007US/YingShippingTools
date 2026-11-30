#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"

for dir in backend frontend; do
  if [ ! -d "$ROOT/$dir/node_modules" ]; then
    echo "安装 $dir 依赖..."
    npm --prefix "$ROOT/$dir" install
  fi
done

cleanup() {
  trap - INT TERM
  kill 0 2>/dev/null || true
}
trap cleanup INT TERM

echo "启动后端 API：http://localhost:3004"
npm --prefix "$ROOT/backend" run dev &

echo "启动前端页面：http://localhost:5174"
npm --prefix "$ROOT/frontend" run dev &

wait
