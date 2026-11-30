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
