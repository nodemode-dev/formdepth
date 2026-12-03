@echo off
setlocal
cd /d "%~dp0"
if not exist venv\Scripts\activate.bat ( echo [formdepth] backend venv missing, run formdepth.bat install & exit /b 1 )
call venv\Scripts\activate.bat
if not defined FORMDEPTH_HOST set "FORMDEPTH_HOST=127.0.0.1"
if not defined FORMDEPTH_PORT set "FORMDEPTH_PORT=8294"
if "%FORMDEPTH_PORT%"=="5294" goto :clash
if "%FORMDEPTH_PORT%"=="5295" goto :clash
python -c "import socket; socket.socket().bind(('127.0.0.1', int('%FORMDEPTH_PORT%')))" 2>nul || goto :taken
set "WATCH="
if "%FORMDEPTH_RELOAD%"=="1" set "WATCH=--reload --reload-dir app"
if /i "%~1"=="--reload" set "WATCH=--reload --reload-dir app"
uvicorn app.main:app %WATCH% --host %FORMDEPTH_HOST% --port %FORMDEPTH_PORT%
exit /b %ERRORLEVEL%
:clash
echo [formdepth] error: FORMDEPTH_PORT is %FORMDEPTH_PORT%, a port the window takes: 5294 for the window, 5295 for its preview. Unset FORMDEPTH_PORT to use 8294, or set it to another free port.
exit /b 1
:taken
echo [formdepth] error: port %FORMDEPTH_PORT%, the engine's, is taken by another program or is not a port number. Stop that program, or set FORMDEPTH_PORT to a free port.
exit /b 1
