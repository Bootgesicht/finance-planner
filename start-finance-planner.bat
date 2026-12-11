@echo off
setlocal
title Finance Planner Launcher

if exist "%~dp0finance-planner-secrets.bat" call "%~dp0finance-planner-secrets.bat"

echo ========================================
echo        Finance Planner starten
echo ========================================
echo.

echo Backend wird gestartet...
start "Finance Planner - Backend" cmd /k "cd /d ""%~dp0"" && mvn -f backend\pom.xml spring-boot:run"

echo Frontend wird gestartet...
set "FINANCE_PLANNER_JONAS_PASSWORD="
set "FINANCE_PLANNER_ANNINA_PASSWORD="
start "Finance Planner - Frontend" cmd /k "cd /d ""%~dp0frontend"" && npm run dev"

echo.
echo Backend und Frontend wurden gestartet.
echo Dieses Fenster kann geschlossen werden.

exit /b
