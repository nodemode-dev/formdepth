@echo off
setlocal EnableExtensions DisableDelayedExpansion
cd /d "%~dp0.."
if not exist backend\venv\Scripts\python.exe ( echo [formdepth] error: engine venv missing, run formdepth.bat install 1>&2 & exit /b 1 )
"backend\venv\Scripts\python.exe" setup\agents.py %*
exit /b %ERRORLEVEL%
