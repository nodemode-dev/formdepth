@echo off
setlocal
cd /d "%~dp0.."
if not defined FORMDEPTH_PORT set "FORMDEPTH_PORT=8294"
if "%FORMDEPTH_PORT%"=="5294" goto :clash
if "%FORMDEPTH_PORT%"=="5295" goto :clash
for /f %%i in ('powershell -NoProfile -Command "[guid]::NewGuid().ToString('N')+[guid]::NewGuid().ToString('N')"') do set "FORMDEPTH_WINDOW_CLAIM=%%i"
start "FormDepth engine" cmd /k "cd /d %cd% && setup\boot_backend.bat"
set "CLAIM_SHOWN=%FORMDEPTH_WINDOW_CLAIM%"
set "FORMDEPTH_WINDOW_CLAIM="
start "FormDepth frontend" cmd /k "cd /d %cd% && setup\boot_frontend.bat"
echo [formdepth] open the window at http://localhost:5294/#claim=%CLAIM_SHOWN% (once; it keeps its key on reload) and engine http://127.0.0.1:%FORMDEPTH_PORT%
exit /b 0
:clash
echo [formdepth] error: FORMDEPTH_PORT is %FORMDEPTH_PORT%, a port the window takes: 5294 for the window, 5295 for its preview. Unset FORMDEPTH_PORT to use 8294, or set it to another free port.
exit /b 1
