@echo off
chcp 65001 >nul
cd /d "%~dp0"
node "%~dp0merge-moments-to-main.js"
echo.
echo 如果上面没有报错，请回到浏览器按 Ctrl+F5 强制刷新。
pause
