@echo off
setlocal
cd /d "%~dp0..\backend"
if not exist venv\Scripts\activate.bat ( echo [formdepth] engine venv missing, run formdepth.bat install & exit /b 1 )
call venv\Scripts\activate.bat
echo [formdepth] installing the model runtime the desktop engine carries: numpy, Pillow, OpenCV, matplotlib, ONNX Runtime
pip install -r requirements-ml.txt || exit /b 1
if exist requirements_desktop.txt ( pip install -r requirements_desktop.txt || exit /b 1 ) else ( pip install pyinstaller==6.22.3 || exit /b 1 )
where cargo >nul 2>nul || ( echo [formdepth] Rust is not installed, get it from https://rustup.rs & exit /b 1 )
if not exist ..\frontend\node_modules\.bin\tauri.cmd ( call ..\setup\install_frontend.bat || exit /b 1 )
echo [formdepth] desktop toolchain ready
exit /b 0
