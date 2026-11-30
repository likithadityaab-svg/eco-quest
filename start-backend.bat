@echo off
cd /d "%~dp0backend"
call npm install
node server.js
