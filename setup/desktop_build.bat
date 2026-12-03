@echo off
setlocal
cd /d "%~dp0.."
where cargo >nul 2>nul || ( echo [formdepth] Rust not found, run formdepth.bat install-desktop & exit /b 1 )
if not exist frontend\node_modules\.bin\tauri.cmd ( echo [formdepth] the Tauri command line is missing, run formdepth.bat install-desktop & exit /b 1 )
call setup\build_frontend.bat || exit /b 1
call setup\freeze_backend.bat || exit /b 1
if not exist src-tauri\icons\icon.ico echo [formdepth] src-tauri\icons has no icon.ico: the bundle needs the app's icons, see src-tauri\HASHOUT_LOG.md
call frontend\node_modules\.bin\tauri.cmd build %* || exit /b 1
if defined CARGO_TARGET_DIR echo [formdepth] bundles are in "%CARGO_TARGET_DIR%\release\bundle"
if not defined CARGO_TARGET_DIR echo [formdepth] bundles are in src-tauri\target\release\bundle
exit /b 0
