---
name: install-and-boot
description: Installs, boots and diagnoses a FormDepth checkout through the ./formdepth dispatcher and setup scripts. Use for a fresh clone, install, doctor, boot, ports, environment variables, the data folder and the window key.
---

# Install and boot

## Prerequisites

`./formdepth doctor` is the authority; its rules live in `setup/doctor` and `setup/lib.sh`. Today: Node 22.12 or newer with npm, Python 3.12 or newer, and for desktop builds Rust (`https://rustup.rs`) plus `libwebkit2gtk-4.1-dev` on Linux. When the README and the doctor disagree, follow the doctor.

## Install order

| Command | Effect |
| --- | --- |
| `chmod +x formdepth formdepth_oc_install build_app` | One time, on macOS and Linux, if the checkout lost the bits. |
| `./formdepth install` | Same as `./formdepth_oc_install`: the engine venv in `backend/venv` from `backend/requirements.txt`, then the window's packages with `npm ci`. Asks nothing; stops at the first error. |
| `./formdepth install --lite` | Accepted for formcompiler's sake and installs the same: FormDepth has no optional heavy part. |
| `./formdepth install-desktop` | Installs the ONNX model runtime (`requirements-ml.txt`, which every release's engine carries) and PyInstaller into the engine venv, and checks the Rust and Tauri toolchain. |

Windows uses the `.bat` twins: `formdepth_oc_install.bat`, `formdepth.bat`, `build_app.bat`.

## Boot

| Command | Starts |
| --- | --- |
| `./formdepth` (also `boot`, `dev`) | The engine on 127.0.0.1:8294 and the window's Vite server on localhost:5294; Ctrl-C stops both. The engine reloads on a change under `backend/app` only with `FORMDEPTH_RELOAD=1`, since a reload drops what it holds and writes a new window key. |
| `./formdepth backend` | The engine only; `./formdepth backend --reload` watches `backend/app`. |
| `./formdepth frontend` | The window only; it proxies `/api` to the engine's port. |
| `./formdepth build` then `./formdepth serve` | The window built into `frontend/dist`, served by the engine on 8294. |
| `./formdepth desktop dev` | The Tauri shell with the frozen engine beside it (freezes once if there is none). |
| `./formdepth mcp` | The MCP server on stdio (the formdepth-driving pack). |
| `./formdepth cli [command] [args]` | One catalogue command from the shell. |

After booting, `python3 skills/formdepth-harness/scripts/health_probe.py --wait 30` waits for `GET /api/health`. A busy port stops the boot with a sentence. Move the engine with `FORMDEPTH_PORT` (the window's proxy follows it) instead of stopping a process you did not start; other agents may boot from the same tree.

## Data folder and the window key

The engine keeps its state in `FORMDEPTH_DATA_DIR`, else beside the app with `FORMDEPTH_PORTABLE=1`, else the platform's app data folder under `FormDepth`. For a throwaway run set `FORMDEPTH_DATA_DIR` to a temporary folder; never point a trial at the owner's real data folder.

Every `/api` route needs the window key, sent as a header; only `/api/health` is open. The desktop shell reads the key from the engine's standard output; a browser window opened from the address `./formdepth` or `serve` prints (ending `#claim=`) trades that one-time code for it once. An outside agent never gets it: the stdio bridge and the command line use `agent.token`, which reaches `/mcp` only. A probe that gets 401 or 403 on a write route is the guard working, not a bug. `references/ports-and-env.md` lists every variable and file.

## Common failures

- `engine venv missing, run ./formdepth install`: the scripts source `backend/venv`; run the install.
- The doctor says Node is too old: install Node 22.12 or newer; do not lower the floor in `setup/lib.sh`.
- The window loads but every action fails: the engine is not on the port the proxy uses (`FORMDEPTH_PORT`).
- `desktop dev` or `desktop build` fails on Linux at WebKitGTK: install `libwebkit2gtk-4.1-dev`; the doctor names it.
