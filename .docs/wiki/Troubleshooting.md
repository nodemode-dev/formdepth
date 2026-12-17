# Troubleshooting

Real failure modes, taken from `CHANGELOG.md`, the `HASHOUT_LOG.md` files and `docs/MANUAL.md`, each with its fix. Start with `./formdepth doctor`: it checks the toolchain, the installs, the model runtime, PyTorch, FFmpeg, the ports, and whether the running engine is older than its code.

## Starting

| Symptom | Cause | Fix |
| --- | --- | --- |
| The launcher stops with a sentence about a port and exit 1 | 8294 (engine) or 5294 (window) is in use; Vite runs with `strictPort` | stop the other program, or set `FORMDEPTH_PORT` for the engine |
| The status bar says the engine is not connected | the engine stopped or never started | desktop: quit and start again; checkout: `./formdepth`, then `./formdepth doctor` |
| The desktop app shows a sentence instead of the window | the engine refused to start and printed its reason (`formdepth-start-error:`) | act on that sentence; on Android, a provider-key store that cannot be unwrapped also stops the engine |
| `doctor` says the running engine is older than its code | an engine from before a pull is still running | stop it and run `./formdepth` again |
| Linux AppImage crashes at start on Wayland with `EGL_BAD_PARAMETER` | the AppImage's own Wayland libraries are older than the system's Mesa needs | fixed in v0.9.0 by `src-tauri/src/system_wayland.rs`; update |
| Windows installer stops with a file error | it ran over a running FormDepth engine | fixed in v0.9.0 (the installer ends the engine first); quit FormDepth and run it again on older builds |

## Models and runtime

| Symptom | Cause | Fix |
| --- | --- | --- |
| A model's card says "(needs PyTorch)", or a run is refused with `runtime_missing` | the model needs PyTorch | Models, Model runtime, PyTorch, Install (installed app); `./formdepth install-ml --torch` (checkout) |
| PyTorch install says it needs a Python version | an installed app builds the PyTorch runtime with a Python of the engine's own version | install that version from python.org, then Install again |
| Download stays off | a your-choice model's licence is not accepted (`licence_not_accepted`) | tick the box on its card; only the person can |
| A download is deleted and the card says so | a file did not match its SHA-256 | Download again; it resumes from what was good |
| A run is refused with `model_not_installed` | the model was removed or never downloaded | download it on the Models page |
| A first installed FormDepth could not make any depth map | before v0.8.0 installers carried no model runtime | update; every installer since carries ONNX Runtime |

## Depth and video

| Symptom | Cause | Fix |
| --- | --- | --- |
| Refused with `input_too_large` | the run would need more memory than the computer can spare (60% of memory, 85% of what is free) | use the input size the message names, or close programs; `FORMDEPTH_MEMORY_GUARD=off` turns the check off |
| Refused with `range_too_long` | a Video Depth Anything range would not fit | a shorter range, as named |
| Refused with `flat_map` | the picture has nothing to measure | expected; a batch goes on with the rest |
| Video does nothing, or `ffmpeg_missing` | FFmpeg or FFprobe is not found | install it (the FFmpeg card gives the line), press Look again; or set `FORMDEPTH_FFMPEG` and `FORMDEPTH_FFPROBE` |
| Refused with `formvfx_not_running` | FormVFX is not running or its health check did not answer | start FormVFX |
| In a narrow window the Depth bar's file choices were cut off | before v0.9.1 | update; they fold into a Files button now |

## Agents

| Symptom | Cause | Fix |
| --- | --- | --- |
| An agent's change never happens | the question in the window was not answered within 90 seconds, the window was closed, or Outside agents is set to Block | answer in the window; check Outside agents in the dock's menu |
| An agent cannot read a picture by path | outside agents are limited to the agent folder | add the picture from the window first |
| Windows: Claude Code, Codex or Chat would not start, or a `.cmd` program got changed words | the older program finder passed words through the command interpreter | fixed in v0.9.0 (finder 1.2.0); update |
| Windows: the terminal tab did not start the shell | `COMSPEC` was quoted, spaced or missing | fixed in v0.9.0 |
| `agents check` fails in CI | a command changed without `./formdepth agents sync` | run it and commit what it writes |

## Building

| Symptom | Cause | Fix |
| --- | --- | --- |
| The frozen engine's `--selfcheck` fails | the ONNX tier is missing from the venv the freeze read | `./formdepth install-desktop`, then freeze again |
| Windows: `formdepth.bat freeze` passed two data folders as one argument | a quoting bug | fixed in v0.10.0 |
| `build_app` stops | see `build_app.log` beside it | `./build_app --clean` rebuilds the Rust side and the frozen engine from nothing |
| Android build stops for pydantic-core | its wheel is built by `setup/android_wheels.py` and must match the pin | check Python 3.13 is `python3.13` and the SDK and NDK are found |

## Android

| Symptom | Cause | Fix |
| --- | --- | --- |
| "Not available on Android" (`not_on_android`) | PyTorch models, video, sends and terminal tabs do not run there | use a computer for them |
| A model run stops when the app goes to the background | the model runs in the window | keep FormDepth open while it works |
| No way to save a result to Downloads or Drive | ACTION_CREATE_DOCUMENT saving is not built | known gap ([[Android]]) |
| The Termux tab lists nothing | permission or property missing | allow FormDepth to run commands in Termux and add `allow-external-apps=true` to `~/.termux/termux.properties` |

## Related

[[Getting-Started]] · [[Android]] · [[Models-and-Runtime]]
