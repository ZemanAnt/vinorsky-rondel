@echo off
cd /d "%~dp0"
where npm >nul 2>&1 || (echo Nainstalujte Node.js LTS a spustte znovu. & pause & exit /b 1)
call npm install --ignore-scripts
if errorlevel 1 (pause & exit /b 1)
call npm run prepare-engine
if errorlevel 1 (pause & exit /b 1)
start "" "%~dp0index.html"
