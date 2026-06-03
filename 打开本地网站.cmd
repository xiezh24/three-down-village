@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo 正在启动本地网站...
echo.
echo 访问地址：http://localhost:8080/index.html
echo.
node "%~dp0server.js" --port 8080
echo.
echo 网站服务已停止。请检查 Node.js 是否已安装，或把此窗口中的报错发给 Codex。
pause
