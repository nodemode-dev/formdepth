# Getting Started

How to get FormDepth: the released desktop app, the Android APK, or a checkout you run and build yourself.

## The desktop app

| Platform | Where |
| --- | --- |
| macOS, Windows, Linux | https://formai.tools/get/formdepth/macos (or windows, or linux at the end), or the FormDepth releases on formcompiler's release page (https://github.com/nodemode-dev/formcompiler/releases?q=formdepth-v) |

formcompiler builds macOS (Apple silicon and Intel), Windows x64 and Linux x64 from `apps/formdepth.json`. Every installer carries ONNX Runtime, so a first depth map needs only Depth Anything V2 Small's download from the Models page. The other models need PyTorch, which the Models page installs; video needs FFmpeg.

## The Android APK

`formdepth-<version>-android-arm64.apk` is attached to the same formcompiler release (v0.10.0 is the first). It needs **Android 14 or later on 64-bit Arm** (arm64-v8a). It is in testing and unchecked on a physical device; see [[Android]] for what works.

## Run from source

**Requires:** Node 22.12 or newer (`.nvmrc` says 22), Python 3.12 or newer, git; Rust only for the desktop app.

### macOS and Linux

```sh
git clone git@github.com:nodemode-dev/formdepth.git
cd formdepth
./formdepth_oc_install           # the engine's venv and the window's packages
./formdepth install-ml           # ONNX Runtime and the imaging packages (about 150 MB)
./formdepth install-ml --torch   # PyTorch too, for every model but V2 Small and SAM 2.1 picture masks
./formdepth                      # engine on 127.0.0.1:8294, window on http://localhost:5294
```

`install-ml --index-url <PyTorch index>` picks PyTorch's CUDA or CPU build. Video needs FFmpeg on the PATH (`brew install ffmpeg`, `sudo apt install ffmpeg`); `FORMDEPTH_FFMPEG` and `FORMDEPTH_FFPROBE` point at other copies.

### Windows

The same steps with the batch twins: `formdepth_oc_install.bat`, then `formdepth.bat install-ml`, then `formdepth.bat`. FFmpeg: `winget install Gyan.FFmpeg`.

## The dispatcher

`./formdepth` (and `formdepth.bat`) runs everything through `setup/`. `./formdepth help` lists it all.

| Command | Does |
| --- | --- |
| `./formdepth` (or `boot`, `dev`) | the engine (8294) and the window (5294) together, through `setup/boot_all` |
| `./formdepth install` | the engine's venv and the window's packages (`setup/install_all`) |
| `./formdepth install-ml [--torch]` | the model runtime (`setup/install_ml`) |
| `./formdepth install-desktop` | PyInstaller and a check of the Rust and Tauri toolchain (`setup/install_desktop`) |
| `./formdepth backend`, `frontend` | one half only |
| `./formdepth build` | the window's production build into `frontend/dist` |
| `./formdepth serve` | the built window served by the engine on 127.0.0.1:8294 |
| `./formdepth freeze` | the engine frozen with PyInstaller into the shell's engine folder (src-tauri/engine, made by the build) |
| `./formdepth desktop dev` | the desktop window in development (after `install-desktop`) |
| `./formdepth desktop build --config <file>` | the desktop bundle; the step formcompiler runs |
| `./formdepth doctor` | checks the toolchain, the installs, the model runtime, FFmpeg and the ports |
| `./formdepth mcp` | the MCP server on stdio |
| `./formdepth cli <command>` | a catalogue command from the command line |
| `./formdepth agents sync`, `check`, `status`, `install` | the agent kit ([[Agents-and-MCP]]) |
| `./formdepth claude`, `codex`, `cursor`, `antigravity`, `grok` | start that program here with the MCP server attached |
| `./formdepth clean [--all]` | remove build output (`--all` also the venv and `node_modules`) |
| `./formdepth version` | the version and commit |

## Build the desktop app yourself

```sh
./formdepth install-desktop
./build_app            # --open, --clean, --no-install (macOS), --install (Linux .deb), --config FILE
```

`build_app` (and `build_app.bat`) freezes the engine, builds the Tauri bundle and, by default, copies the macOS app to Applications. Every step's output goes to `build_app.log`. On macOS the frozen engine is signed with `APPLE_SIGNING_IDENTITY` when it is set, ad hoc otherwise.

## Ports and folders

| What | Where |
| --- | --- |
| Window (Vite) | http://localhost:5294, preview 5295 |
| Engine | http://127.0.0.1:8294 (`FORMDEPTH_PORT` moves it) |
| Data folder | see [[Manual-Files-and-Export]]; `FORMDEPTH_DATA_DIR` moves it |

## Related

[[Architecture]] · [[Development-Workflow]] · [[Troubleshooting]]
