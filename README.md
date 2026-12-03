<p align="center">
  <img src="assets/app-icon/formdepth-256.png" width="128" height="128" alt="FormDepth icon: three depth planes in perspective, blue at the back to orange at the front">
</p>

<h1 align="center">FormDepth</h1>

<p align="center">
  <b>Depth maps, masks and 3D from your pictures and video, made on your own computer.</b><br>
  Depth Anything 3 and V2, SAM 2.1 and MoGe-2, with results you send to Blender, FormSculpt and FormVis.<br>
  From the FormAI family of apps. Agents use it over MCP. No account.
</p>

<p align="center">
  <img alt="version 0.1.0" src="https://img.shields.io/badge/version-0.1.0-eef0f4?style=flat-square">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-Vite-3178c6?style=flat-square">
  <img alt="Python" src="https://img.shields.io/badge/Python-FastAPI-3776AB?style=flat-square">
  <img alt="Tauri 2" src="https://img.shields.io/badge/Tauri-2-2f7bf5?style=flat-square">
  <img alt="License: Apache-2.0" src="https://img.shields.io/badge/license-Apache--2.0-3a3a3a?style=flat-square">
  <img alt="Status: pre-release" src="https://img.shields.io/badge/status-pre--release-d69e2e?style=flat-square">
</p>

<p align="center">
  <a href="#what-it-is">What it is</a> ·
  <a href="#quick-start">Quick start</a> ·
  <a href="#built-for-agents">Agents</a> ·
  <a href="#under-the-hood">Under the hood</a> ·
  <a href="#development">Development</a> ·
  <a href="#licensing">Licensing</a>
</p>

## What it is

FormDepth turns pictures and video into depth maps, masks and 3D geometry, on your own computer. You drop in a picture or a clip, choose a depth model, and get a 16-bit or full-precision depth map, a SAM 2.1 mask of what you clicked, a normal map, a point cloud or a relief mesh. Send the result to Blender, to FormSculpt or to FormVis, or let an agent do all of it over MCP while you watch in the window.

<table>
  <tr>
    <td width="33%" valign="top"><h3>Your models, your choice</h3>No model ships with FormDepth. You download each one from its publisher on Hugging Face when you want it. Models you may use for anything are marked free to use; non-commercial ones are marked as such and wait for you to accept their licence.</td>
    <td width="33%" valign="top"><h3>Depth to 3D</h3>Depth in 8 and 16 bits or full float, metric depth in metres, normals, point clouds and meshes with the camera that took the picture.</td>
    <td width="33%" valign="top"><h3>Into your other apps</h3>A Blender add-on pulls results into your scene; FormSculpt picks them up from its hand-off folder; FormVis takes depth and masks as layers.</td>
  </tr>
</table>

## What works in 0.2.0

0.2.0 gives FormDepth the Form look. It opens on **Home**: a side panel you can resize or hide, a drop zone for pictures, folders and video, recent projects, the Models page and what each coming version brings. **Preferences** floats beside its section rail, joined to it by the family's wire, and holds sixteen themes (AMOLED Black among them), nine accents or any colour you pick, three densities and whether FormDepth opens on Home. Your theme is in place before the window's first frame. The menu stays under the top bar, takes at most three quarters of the window and shows a small pill when more rows are below. [`docs/MANUAL.md`](docs/MANUAL.md) walks through each part.

The work FormDepth does is still the template's list of notes, and its engine, agent dock and MCP server are the template's. Depth, models and masks arrive in the versions that follow:

| Version | What it brings |
| --- | --- |
| 0.1.0 | the starting point: the Form app template made into FormDepth, with its name, ports, identifier, licence and icon |
| 0.2.0 | the Form look: Home, Preferences on its wire, sixteen themes including AMOLED Black, the menu fix (this version) |
| 0.3.0 | the model catalogue and depth on pictures: Depth Anything V2 and 3, 8-bit, 16-bit and float output, 147 colour maps |
| 0.4.0 | SAM 2.1 masks and video depth |
| 0.5.0 | MoGe-2 geometry, the Blender add-on, the FormSculpt and FormVis hand-offs |
| 0.6.0 | every operation as an MCP tool, and FormDepth's own skill packs |

## Quick start

**Requires:** Node 22.12 or newer and Python 3.12 or newer; Rust only for the desktop app.

```sh
git clone https://github.com/nodemode-dev/formdepth.git
cd formdepth
./formdepth_oc_install    # the engine's venv and the window's packages
./formdepth               # the window at http://localhost:5294
```

On Windows use `formdepth_oc_install.bat` and `formdepth.bat`. `./formdepth doctor` checks the toolchain, the installs and the ports.

| Service | Address | Notes |
| --- | --- | --- |
| Window | http://localhost:5294 | Vite, this computer only; `./formdepth frontend` alone |
| Window preview | http://localhost:5295 | `npm run preview` in `frontend/` after a build |
| Engine | http://127.0.0.1:8294 | `FORMDEPTH_PORT` moves it; `./formdepth backend` alone |

The desktop app: `./formdepth install-desktop`, then `./formdepth desktop dev` to run it or `./build_app` to build and install it. The icons in `src-tauri/icons` are a stand-in made from `assets/formdepth_mark.svg`.

## Built for agents

```sh
./formdepth mcp                       # the MCP server on stdio
./formdepth cli help                  # the command line over the same catalogue
./formdepth agents install [--dry-run]   # register the server with Claude Code, Codex, Cursor and Antigravity
./formdepth agents sync | check       # write or check agents/manifest.json, the command reference and the mirrors
```

A checkout already names the server for Claude Code ([`.mcp.json`](.mcp.json)), Cursor ([`.cursor/mcp.json`](.cursor/mcp.json)) and Codex ([`.codex/config.toml`](.codex/config.toml)). Two skill packs live in [`skills/`](skills): `formdepth-harness`, for changing this code, and `formdepth-driving`, for using the running app; its `references/command-catalogue.md` lists every tool and command and is written by `agents sync`. The agent dock in the window runs a terminal and the agent programs beside the notes, each tab connected to this engine.

## What FormDepth sends over the network

Nothing. It has no account, no telemetry and no update check, and the engine listens on 127.0.0.1 only. When an agent program is missing, the dock shows the line that installs it and never runs it. From 0.3.0 the one exception is a model you choose to download, fetched from its publisher's Hugging Face repository and checked against its pinned hash; FormDepth asks before each download.

## Under the hood

- **Window:** vanilla TypeScript and Vite, no framework; colours, spacing and layers from one tokens file, dark by default.
- **Engine:** Python and FastAPI, bound to 127.0.0.1; every route that changes something needs the window's key.
- **Desktop:** a Tauri 2 shell that starts the frozen engine beside the window.
- **Commands:** a registry in `backend/app/cmd/`; a command is a module that registers itself.

## Development

| Command | What it does |
| --- | --- |
| `./formdepth build` | production build of the window into `frontend/dist` |
| `./formdepth serve` | the built window served by the engine on 127.0.0.1:8294 |
| `./formdepth freeze` | the engine frozen into `src-tauri/engine` |
| `./formdepth desktop build --config <file>` | the desktop bundle, as formcompiler builds it |
| `./formdepth clean [--all]` | remove build output (and the installs) |
| `./formdepth version` | the version and commit |

Read [CLAUDE.md](CLAUDE.md) before changing anything; its laws bind people and agents alike. [CONTRIBUTING.md](CONTRIBUTING.md) says what CI runs, [docs/](docs) how a new app is made from this one and how it is released.

## Status

0.1.0, pre-release and in development. It is made to run from source on macOS, Linux and Windows; desktop builds come from formcompiler once the app is in its registry. Releases are made by the family's compiler from [`apps/formdepth.json`](apps/formdepth.json), never by this repository.

## Licensing

Apache-2.0, see [LICENSE](LICENSE). Copyright 2026 NodeAgentc, Inc. Every dependency and every family source is listed in [NOTICE.md](NOTICE.md).

Model weights are not part of FormDepth and are not covered by its licence. Each model you download comes under its publisher's own licence, which FormDepth shows before the download; some, such as the larger Depth Anything models, are for non-commercial use only.
