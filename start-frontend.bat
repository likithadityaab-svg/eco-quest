@echo off
cd /d "%~dp0frontend"
call npm install
call npx vite
