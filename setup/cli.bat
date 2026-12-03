@echo off
setlocal EnableExtensions DisableDelayedExpansion
cd /d "%~dp0..\backend"
if not exist venv\Scripts\python.exe ( echo [formdepth] engine venv missing, run formdepth.bat install 1>&2 & exit /b 1 )
"venv\Scripts\python.exe" formdepth_engine.py cli %*
exit /b %ERRORLEVEL%
