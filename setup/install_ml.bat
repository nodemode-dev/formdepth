@echo off
setlocal
set TORCH=0
set INDEX=
:args
if "%~1"=="" goto :run
if /i "%~1"=="--torch" ( set "TORCH=1" & shift & goto :args )
if /i "%~1"=="--index-url" (
  if "%~2"=="" ( echo [formdepth] error: --index-url needs a URL 1>&2 & exit /b 2 )
  set "INDEX=%~2"
  set "TORCH=1"
  shift & shift & goto :args
)
echo [formdepth] error: install-ml takes --torch and --index-url URL, not %~1 1>&2
exit /b 2
:run
cd /d "%~dp0..\backend"
if not exist venv\Scripts\activate.bat ( echo [formdepth] error: engine venv missing, run formdepth.bat install 1>&2 & exit /b 1 )
call venv\Scripts\activate.bat
echo [formdepth] installing the model runtime: numpy, Pillow, OpenCV, matplotlib, ONNX Runtime (about 150 MB)
pip install -r requirements-ml.txt || exit /b 1
if "%TORCH%"=="1" (
  echo [formdepth] installing PyTorch and the Depth Anything 3 helpers (about 1 GB on CPU, more with CUDA)
  if defined INDEX ( pip install torch torchvision --index-url "%INDEX%" || exit /b 1 )
  pip install -r requirements-torch.txt || exit /b 1
) else (
  echo [formdepth] skipped PyTorch: V2 Base and Large, Depth Anything 3, Video Depth Anything, MoGe-2 and following masks through video need it; add --torch to install it
)
python -c "import json, sys; sys.path.insert(0, '.'); from app.depth import runtime; print(json.dumps(runtime.report(), indent=2))"
echo [formdepth] model runtime installed; restart FormDepth if it is running
exit /b 0
