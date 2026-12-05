@echo off
setlocal
cd /d "%~dp0.."
set "FAIL=0"
if not defined FORMDEPTH_PORT set "FORMDEPTH_PORT=8294"
where node >nul 2>nul && ( echo   ok     node ) || ( echo   FAIL   node, Node 22.12 or newer is required & set "FAIL=1" )
where npm >nul 2>nul && ( echo   ok     npm ) || ( echo   FAIL   npm & set "FAIL=1" )
where py >nul 2>nul && ( echo   ok     python launcher ) || ( where python >nul 2>nul && ( echo   ok     python ) || ( echo   FAIL   Python 3.12 or newer is required & set "FAIL=1" ) )
if exist backend\venv\Scripts\activate.bat ( echo   ok     engine venv ) else ( echo   warn   engine venv, run formdepth.bat install )
if exist frontend\node_modules ( echo   ok     frontend node_modules ) else ( echo   warn   frontend deps, run formdepth.bat install )
where cargo >nul 2>nul && ( echo   ok     rust for desktop builds ) || ( echo   warn   rust, desktop builds need https://rustup.rs )
if exist frontend\node_modules\.bin\tauri.cmd ( echo   ok     tauri command line ) else ( echo   warn   tauri command line, desktop builds need formdepth.bat install-desktop )
if not exist backend\venv\Scripts\python.exe ( echo   warn   pyinstaller, freezing the engine needs formdepth.bat install-desktop ) else ( "backend\venv\Scripts\python.exe" -m PyInstaller --version >nul 2>nul && ( echo   ok     pyinstaller in the engine venv ) || ( echo   warn   pyinstaller, freezing the engine needs formdepth.bat install-desktop ) )
set "VPY=backend\venv\Scripts\python.exe"
set "HAS=import importlib.util as u, sys; sys.exit(0 if all(u.find_spec(n) for n in sys.argv[1:]) else 1)"
if exist %VPY% ( "%VPY%" -I -c "%HAS%" numpy cv2 PIL matplotlib onnxruntime >nul 2>nul && ( echo   ok     model runtime ^(ONNX^) in the engine venv ) || ( echo   warn   model runtime, depth maps need formdepth.bat install-ml ^(install-desktop installs it for a desktop build^) ) )
if exist %VPY% ( "%VPY%" -I -c "%HAS%" torch >nul 2>nul && ( echo   ok     pytorch in the engine venv ) || ( echo   warn   pytorch, the larger models and video masks need formdepth.bat install-ml --torch ) )
where ffmpeg >nul 2>nul && where ffprobe >nul 2>nul && ( echo   ok     ffmpeg and ffprobe ) || ( echo   warn   ffmpeg, video needs FFmpeg and FFprobe on the PATH ^(winget install Gyan.FFmpeg^) )
if exist src-tauri\icons\icon.ico ( echo   ok     desktop icons ) else ( echo   warn   desktop icons, src-tauri\icons has no icon.ico )
for %%p in (5294 5295 %FORMDEPTH_PORT%) do (
  netstat -an | findstr /r /c:"127.0.0.1:%%p .*LISTENING" >nul && ( echo   warn   port %%p already in use ) || ( echo   ok     port %%p free )
)
set "SAID="
if exist backend\venv\Scripts\python.exe for /f "usebackq delims=" %%s in (`"backend\venv\Scripts\python.exe" -I -c "import json,urllib.request as u;h=json.load(u.urlopen('http://127.0.0.1:%FORMDEPTH_PORT%/api/health',timeout=2));print('restart' if h.get('app')=='formdepth' and h.get('restart') else 'current')" 2^>nul`) do set "SAID=%%s"
if "%SAID%"=="restart" echo   warn   running engine, it started before its code last changed, so it runs the old code: restart it to use the new code
if "%SAID%"=="current" echo   ok     running engine runs the code on disk
if "%FORMDEPTH_PORT%"=="5294" set "FAIL=1"
if "%FORMDEPTH_PORT%"=="5295" set "FAIL=1"
if "%FORMDEPTH_PORT%"=="5294" echo   FAIL   engine port, FORMDEPTH_PORT is 5294, a port the window takes; unset it to use 8294, or set it to another free port
if "%FORMDEPTH_PORT%"=="5295" echo   FAIL   engine port, FORMDEPTH_PORT is 5295, a port the window takes; unset it to use 8294, or set it to another free port
if "%FAIL%"=="0" ( echo [formdepth] ready ) else ( echo [formdepth] fix the FAIL lines above )
exit /b %FAIL%
