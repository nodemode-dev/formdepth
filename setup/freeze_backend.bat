@echo off
setlocal
cd /d "%~dp0.."
set "ROOT=%cd%"
if not exist backend\venv\Scripts\activate.bat ( echo [formdepth] engine venv missing, run formdepth.bat install & exit /b 1 )
call backend\venv\Scripts\activate.bat
python -c "import PyInstaller" >nul 2>nul || ( echo [formdepth] PyInstaller missing, run formdepth.bat install-desktop & exit /b 1 )
if not exist frontend\dist\index.html ( call setup\build_frontend.bat || exit /b 1 )
cd backend
set "EXTRA="
python -c "import winpty" >nul 2>nul && set "EXTRA=--hidden-import winpty --collect-binaries winpty"
if exist "%ROOT%\backend\app\data" set EXTRA=%EXTRA% --add-data "%ROOT%\backend\app\data;app\data"
if exist build\pyinstaller rmdir /s /q build\pyinstaller
if exist dist-engine rmdir /s /q dist-engine
if exist build\runtime rmdir /s /q build\runtime
mkdir build\runtime
python -m pip freeze --exclude-editable --exclude pyinstaller --exclude pyinstaller-hooks-contrib --exclude altgraph --exclude macholib --exclude pefile --exclude pywin32-ctypes --exclude setuptools > build\runtime\constraints.txt || exit /b 1
copy /y requirements-torch.txt build\runtime\requirements-torch.txt >nul || exit /b 1
set "PYTHONPATH=%ROOT%\backend;%PYTHONPATH%"
pyinstaller --noconfirm --clean --onedir --name formdepth-engine --distpath dist-engine --workpath build\pyinstaller --specpath build\pyinstaller --add-data "%ROOT%\frontend\dist;frontend_dist" --add-data "%ROOT%\skills;skills" --add-data "%ROOT%\backend\vendor;vendor" --add-data "%ROOT%\backend\app\video\shims;app\video\shims" --add-data "%ROOT%\backend\app\geometry\shims;app\geometry\shims" --add-data "%ROOT%\integrations;integrations" --add-data "%ROOT%\backend\build\runtime;runtime" --add-data "%ROOT%\docs;docs_bundle\docs" --add-data "%ROOT%\CHANGELOG.md;docs_bundle" --paths "%ROOT%\backend" --collect-submodules app --collect-submodules uvicorn --collect-submodules keyring --copy-metadata keyring --exclude-module torch --exclude-module torchvision --exclude-module scipy --additional-hooks-dir "%ROOT%\backend\freeze_hooks" %EXTRA% "%ROOT%\backend\formdepth_engine.py" || exit /b 1
if exist "%ROOT%\src-tauri\engine" rmdir /s /q "%ROOT%\src-tauri\engine"
xcopy /e /i /y /q dist-engine\formdepth-engine "%ROOT%\src-tauri\engine" >nul || exit /b 1
"%ROOT%\src-tauri\engine\formdepth-engine.exe" --selfcheck || exit /b 1
echo [formdepth] engine folder ready: %ROOT%\src-tauri\engine
exit /b 0
