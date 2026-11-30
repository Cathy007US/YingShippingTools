#!/usr/bin/env bash
#
# 一键构建桌面安装包（macOS / Linux 用；Windows 请用 build-electron.bat 或 npm run electron:win）
#
#   macOS:  ./scripts/build-electron.sh mac
#   Windows 交叉构建 Linux: 不支持；请在对应系统构建
#
set -euo pipefail

PLATFORM="${1:-mac}"

echo "==> 1/3 构建前后端"
npm run build

echo "==> 2/3 准备 Electron 资源目录（仅安装生产依赖）"
node electron/prepare-app.cjs

echo "==> 3/3 打包 ${PLATFORM} 安装包"
if [ "$PLATFORM" = "mac" ]; then
  npx electron-builder --mac
elif [ "$PLATFORM" = "win" ]; then
  npx electron-builder --win
elif [ "$PLATFORM" = "linux" ]; then
  npx electron-builder --linux
else
  echo "未知平台: $PLATFORM (可选 mac|win|linux)" >&2
  exit 1
fi

echo "==> 完成。安装包位于 release/ 目录。"
