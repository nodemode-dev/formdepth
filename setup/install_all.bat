@echo off
setlocal
cd /d "%~dp0.."
set "OPT=%~1"
if defined OPT if /i not "%OPT%"=="--lite" ( echo [formdepth] error: the only option of install is --lite, not %OPT% 1>&2 & exit /b 1 )
echo [formdepth] installing engine
call setup\install_backend.bat || exit /b 1
echo [formdepth] installing frontend
call setup\install_frontend.bat || exit /b 1
echo [formdepth] done. Boot with formdepth.bat
exit /b 0
