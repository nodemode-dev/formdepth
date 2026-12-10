@echo off
setlocal
cd /d "%~dp0.."
if not exist frontend\dist\index.html ( call setup\build_frontend.bat || exit /b 1 )
set "FORMDEPTH_DIST=%cd%\frontend\dist"
cd backend
if not exist venv\Scripts\activate.bat ( echo [formdepth] engine venv missing, run formdepth.bat install & exit /b 1 )
call venv\Scripts\activate.bat
if not defined FORMDEPTH_PORT set "FORMDEPTH_PORT=8294"
python -c "import socket; socket.socket().bind(('127.0.0.1', int('%FORMDEPTH_PORT%')))" 2>nul || goto :taken
for /f %%i in ('python -c "import secrets; print(secrets.token_hex(24))"') do set "FORMDEPTH_WINDOW_CLAIM=%%i"
echo [formdepth] open the window at http://127.0.0.1:%FORMDEPTH_PORT%/#claim=%FORMDEPTH_WINDOW_CLAIM% (once; it keeps its key on reload)
python -m uvicorn app.main:app --host 127.0.0.1 --port %FORMDEPTH_PORT%
exit /b %ERRORLEVEL%
:taken
echo [formdepth] error: port %FORMDEPTH_PORT%, the engine's, is taken by another program or is not a port number. Stop that program, or set FORMDEPTH_PORT to a free port.
exit /b 1
