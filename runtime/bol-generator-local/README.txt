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
