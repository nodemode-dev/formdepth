<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/app-icon/formdepth-dark-256.png">
    <img src="assets/app-icon/formdepth-light-256.png" width="128" height="128" alt="FormDepth icon: nested rounded squares in a pink to violet ribbon, receding into the tile, on a dark tile in dark mode and a light tile in light mode">
  </picture>
</p>

<h1 align="center">FormDepth</h1>

<p align="center">
  <b>Depth maps, masks and 3D from your pictures and video; the depth app of the Form family.</b><br>
  Depth Anything 3 and V2, SAM 2.1 and MoGe-2 on your own computer, with results you send to Blender, FormSculpt and FormVis.<br>
  No account, and agents drive every step over MCP.
</p>

<p align="center">
  <img alt="Status: Live - v0.11.2" src="https://img.shields.io/badge/status-Live%20--%20v0.11.2-2ea043?style=flat-square">
  <img alt="version 0.11.2" src="https://img.shields.io/badge/version-0.11.2-eef0f4?style=flat-square">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-Vite-3178c6?style=flat-square&logo=typescript&logoColor=white">
  <img alt="Python" src="https://img.shields.io/badge/Python-FastAPI-3776ab?style=flat-square">
  <img alt="macOS, Windows, Linux" src="https://img.shields.io/badge/macOS%20%C2%B7%20Windows%20%C2%B7%20Linux-Tauri%202-2f7bf5?style=flat-square">
  <img alt="License: Apache-2.0" src="https://img.shields.io/badge/license-Apache--2.0-3a3a3a?style=flat-square">
  <a href="https://github.com/nodemode-dev/formcompiler/releases?q=formdepth-v&expanded=true"><img alt="Latest release: 0.8.1" src="https://img.shields.io/badge/release-0.8.1-3fb950?style=flat-square"></a>
</p>

<p align="center">
  <a href="#download"><b>Download FormDepth</b></a> ·
  <a href="#run-it-from-source">Run it from source</a>
</p>

<br>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: light)" srcset="docs/images/formdepth-depth-light.webp">
    <img src="docs/images/formdepth-depth.webp" alt="FormDepth's Depth module with NASA's astronaut portrait and the depth map Depth Anything V2 Small made of it side by side on the stage, the Navigator and Presets on the left, the colour maps and the histogram on the right, and four pictures in the filmstrip below" width="100%">
  </picture>
  <br>
  <sub>The Depth module: a picture and its depth map side by side, the presets, 170 colour maps and the histogram, and the project's pictures in the filmstrip.</sub>
</p>

<p align="center">
  <a href="#features">Features</a> ·
  <a href="#everything-in-the-box">In the box</a> ·
  <a href="#part-of-the-form-family">Form family</a> ·
  <a href="#built-for-agents">Agents</a> ·
  <a href="#under-the-hood">Under the hood</a> ·
  <a href="#download">Download</a> ·
  <a href="#run-it-from-source">Run from source</a>
</p>

<br>

<table>
  <tr>
    <td width="25%" valign="top"><h3>Your models</h3>No model ships with FormDepth. Each one downloads from its publisher when you want it; free ones are marked, non-commercial ones wait for you to accept their licence.</td>
    <td width="25%" valign="top"><h3>Depth to 3D</h3>Depth in 8 and 16 bits or full float, metric depth in metres, normals, point clouds and meshes with the camera that took the picture.</td>
    <td width="25%" valign="top"><h3>Masks</h3>Click what to keep and SAM 2.1 cuts it out, on a picture or followed through a video, and every export can use it.</td>
    <td width="25%" valign="top"><h3>Agent-ready</h3>Every operation is an MCP tool for Claude Code, Codex, OpenCode, Grok Build, Cursor and Antigravity, and every change waits for you in the window.</td>
  </tr>
</table>

<br>

## Features

<table>
  <tr>
    <td width="50%" valign="top">
      <picture>
        <source media="(prefers-color-scheme: light)" srcset="docs/images/formdepth-editor-light.webp">
        <img src="docs/images/formdepth-editor.webp" alt="FormDepth with four pictures in the filmstrip: NASA's astronaut portrait beside the depth map Depth Anything V2 Small made of it, with the Adjust and Masks panels at the right" width="100%">
      </picture>
      <br><sub>Adjust and Masks beside the stage.</sub>
      <h3>Depth you can develop</h3>
      Smoothing that keeps edges, black and white points, gamma, contrast and levels, then write the map again from the run's raw values as 16-bit PNG, float TIFF, EXR or a colour PNG.
    </td>
    <td width="50%" valign="top">
      <picture>
        <source media="(prefers-color-scheme: light)" srcset="docs/images/formdepth-3d-light.webp">
        <img src="docs/images/formdepth-3d.webp" alt="The 3D view: the astronaut picture raised into a relief mesh from its depth map, seen at an angle, with the Shape, Look and Export panels" width="100%">
      </picture>
      <br><sub>The 3D module: a depth map raised into a relief mesh.</sub>
      <h3>From depth to geometry</h3>
      A relief mesh, a wireframe or a point cloud coloured from the picture, with MoGe-2's camera and normals, written as GLB, PLY or OBJ in metres from the metric models.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <picture>
        <source media="(prefers-color-scheme: light)" srcset="docs/images/formdepth-library-light.webp">
        <img src="docs/images/formdepth-library.webp" alt="The Library: four pictures of the project, each with its size and one depth map" width="100%">
      </picture>
      <br><sub>The Library: every picture and video of the project.</sub>
      <h3>Pictures and video</h3>
      Drop pictures, videos or a folder on the window. Video plays beside its depth on a timeline, steadied from frame to frame, and exports a depth MP4, PNG sequence or EXR frames.
    </td>
    <td width="50%" valign="top">
      <picture>
        <source media="(prefers-color-scheme: light)" srcset="docs/images/formdepth-home-light.webp">
        <img src="docs/images/formdepth-home.webp" alt="FormDepth's Home: Start from your pictures or video with Choose files, Open a folder and Preferences, the recent project with four pictures and four depth maps, and What FormDepth makes, with Depth, Masks and 3D" width="100%">
      </picture>
      <br><sub>Home: start a project, open a recent one, or go to the models and the manual.</sub>
      <h3>Models on your terms</h3>
      Eighteen models from their publishers' Hugging Face repositories, each pinned to one revision and checked by SHA-256, with ONNX Runtime in every installer and PyTorch installed from the Models page.
    </td>
  </tr>
</table>

## Everything in the box

<table>
  <tr>
    <td width="33%" valign="top"><h4>Make</h4>Depth Anything 3 and V2 · Video Depth Anything · MoGe-2 metric depth, camera and normals · SAM 2.1 masks on pictures and through video · Adjust and Develop · Twelve presets · 170 colour maps · Histogram · Normal maps · Relief meshes and point clouds</td>
    <td width="33%" valign="top"><h4>Modules</h4>Depth · Library · Video with a transport and timeline · 3D · Home with Models and the Manual (F1) · Sixteen themes · Agent dock with a terminal and the agent programs</td>
    <td width="33%" valign="top"><h4>Formats</h4>Opens: JPG · PNG · WEBP · BMP · TIFF · MP4 · MOV · WEBM · Writes: 8 and 16-bit PNG · float32 TIFF · EXR · colour PNG · depth MP4 · PNG and EXR sequences · GLB · PLY · OBJ</td>
  </tr>
</table>

## Part of the Form family

FormDepth is a Form app. Its results go to the family's apps first, and come first in every send.

| App | What it does with FormDepth |
| --- | --- |
| [FormVis](https://github.com/nodemode-dev/formvis) | Takes a depth map, colour depth, normal map, matte or the picture as a layer in its open document (FormVis asks you first). |
| [FormVFX](https://github.com/nodemode-dev/formvfx) | Takes depth maps, mattes and whole depth sequences into its composition, and sends its renders back for depth. |
| [FormSculpt](https://github.com/nodemode-dev/formsculpt) | Picks meshes up from its GoF folder, so its Blender and Unreal receivers and FormSurface get them too. |

Other tools are welcome as well: the FormDepth Link add-on brings a send into **Blender** as a displaced plane, a textured relief mesh or a point cloud with a matched camera.

## Built for agents

The window, the command line and the MCP server call the same command catalogue, so what you can click an agent can run. Reads go through; every change waits for your answer in the window, and a model download or a send to another app is asked every time.

```sh
./formdepth run mcp                   # the MCP server on stdio (mcp alone works too)
./formdepth run mcp --check           # one line: the version and how many tools it offers
./formdepth cli help                  # the command line over the same catalogue
./formdepth cli depth run PICTURE...  # depth maps beside the pictures, no window needed
./formdepth cli view ITEM --kind depth --result ID   # a project picture, map or mask as an image file
./formdepth claude | codex | cursor | antigravity | grok   # start an agent here with the server attached
./formdepth agents install [--dry-run]   # register the server with Claude Code, Codex, Cursor, Antigravity and OpenCode
./formdepth agents sync | check       # write or check agents/manifest.json, the command reference and the mirrors
```

A checkout already names the server for Claude Code and Grok Build ([`.mcp.json`](.mcp.json)), Cursor ([`.cursor/mcp.json`](.cursor/mcp.json)), Codex ([`.codex/config.toml`](.codex/config.toml)) and Antigravity ([`.agents/mcp_config.json`](.agents/mcp_config.json)). Three skill packs live in [`skills/`](skills): `formdepth-harness` for changing this code, `formdepth-driving` for using the running app and `formdepth-blender` for the Blender and FormSculpt hand-offs. The server offers the manual, the changelog and the packs as `formdepth://` resources, and three prompts. Refusals carry codes an agent can act on: `licence_not_accepted`, `model_not_installed`, `runtime_missing`, `flat_map`, `input_too_large`, `range_too_long`, `ffmpeg_missing`, `formvfx_not_running`, and on Android `not_on_android`. A depth run that would need more memory than the computer can spare is refused before it starts, so an agent cannot run a Mac out of memory. See [`AGENTS.md`](AGENTS.md).

In the window, the agent dock (Ctrl+J, Cmd+J on a Mac) has a terminal, Chat, Claude Code, Codex, OpenCode, Grok Build, Cursor, Antigravity and Ollama, each connected to FormDepth with a key of its own (Ollama runs a local model and needs none). A program that is not on the computer gets an Install button, which runs its maker's own install command in a dock tab, the command shown, and opens the program when it is done.

## Providers and the Assistant

Preferences, Providers chooses a language model: OpenCode, OpenCode Go, Anthropic, OpenAI, xAI, Google, OpenRouter, Ollama, LM Studio, or any OpenAI-compatible provider of your own, with its address, model (typed, or picked from the provider's list) and key. Keys stay in the system keychain, or, where there is none, encrypted in a file only you can read with its key kept apart; they go only to the provider they belong to. Turn on the Assistant there and the agent dock gains an Assistant tab, where the chosen model works through FormDepth's own commands, as any agent does. It is off until you turn it on.

## Menus and the titlebar

The menu bar (File, Edit, View, Depth, Video, Commands, Window and Help) is built from FormDepth's one command list. On Linux and Windows it sits in FormDepth's own titlebar, with the name in the middle and minimise, maximise and close at the right; on Linux, Preferences, General, "Use the desktop's titlebar" gives the window your desktop's own titlebar instead, with the menus in a row under it. On macOS the menus are only in the menu bar at the top of the screen, never in the window.

## Android

FormDepth for Android runs on Android 14 or newer (64-bit Arm), on tablets, Samsung DeX, Chromebooks and phones: the same window and engine, the engine inside the app. It makes depth maps of pictures with Depth Anything V2 Small and picture masks with SAM 2.1, downloaded from the Models page as on a computer and run in the window with onnxruntime-web (WebGPU where the device offers it, else WebAssembly), and saves them in the same project files; it also develops maps, makes normal maps, meshes and point clouds, adds pictures (also shared from other apps), and has the 3D view (WebGL2), Preferences, Providers and the Assistant. Not available there, and the app says so: the PyTorch models, since PyTorch has no Android build, and video, since Android runs no FFmpeg from an app's storage; use FormDepth on a computer for them. The dock there has the Assistant, Ollama by its address, and Claude Code, Codex, OpenCode and Grok Build when they are installed in Termux. Every menu stays in the menu row, which scrolls sideways on a narrow screen. `setup/build_android` builds the APK; [`android/README.md`](android/README.md) has the details. Android builds are made by FormCompiler and start as experimental.

## Extensions

FormDepth does not host Form extensions yet: it has no Extensions menu, and FormPortal does not install into it. Everything it does is in its own command catalogue, which agents reach over MCP as above.

## Under the hood

- **Window:** vanilla TypeScript and Vite, no framework; colours, spacing and layers from one tokens file, dark by default. Modules register themselves; the 3D module uses three.js, loaded the first time it is shown.
- **Engine:** Python and FastAPI bound to 127.0.0.1; every route that changes something needs the window's key. Commands are modules that register themselves in `backend/app/cmd/`.
- **Models:** the catalogue, store, downloads and licence record in `backend/app/models/`; runners, writers and the job queue in `backend/app/depth/`; masks in `backend/app/masks/`. Depth Anything 3's, V2's, Video Depth Anything's and SAM 2's network code is vendored unchanged in `backend/vendor/` with its Apache-2.0 licence, so no GPL package enters the engine.
- **Video:** FFmpeg and FFprobe, found on your computer and run as separate programs (never bundled).
- **Desktop:** a Tauri 2 shell that starts the frozen engine beside the window.
- **Network:** nothing on its own: no account, no telemetry, no update check. The one exception is a model you choose to download, fetched from its publisher at the pinned revision and checked against its SHA-256; a non-commercial model is never fetched before you accept its licence. The Assistant, when you turn it on, talks only to the provider you chose, and loading a provider's model list asks only that provider. The links to FormVFX, FormVis, FormSculpt and Blender talk only to apps on this computer.

<!-- formbench:start -->
## FormBench

<p>
  <a href="https://formai.tools/benchmarks/formdepth/">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://formai.tools/benchmarks/formdepth/score-dark.svg">
      <img src="https://formai.tools/benchmarks/formdepth/score.svg" alt="FormDepth's current FormBench scores: Parity and Beyond" width="720">
    </picture>
  </a>
</p>

How FormDepth compares with what it replaces and with its open rivals, check by check: [formai.tools/benchmarks/formdepth](https://formai.tools/benchmarks/formdepth/). The picture always shows the newest scores.
<!-- formbench:end -->

## Download

| Platform | Download | Release |
|---|---|---|
| macOS | [Download FormDepth for macOS](https://formai.tools/get/formdepth/macos) | [FormDepth releases on FormCompiler](https://github.com/nodemode-dev/formcompiler/releases?q=formdepth-v&expanded=true) |
| Windows | [Download FormDepth for Windows](https://formai.tools/get/formdepth/windows) | [FormDepth releases on FormCompiler](https://github.com/nodemode-dev/formcompiler/releases?q=formdepth-v&expanded=true) |
| Linux | [Download FormDepth for Linux](https://formai.tools/get/formdepth/linux) | [FormDepth releases on FormCompiler](https://github.com/nodemode-dev/formcompiler/releases?q=formdepth-v&expanded=true) |

All FormDepth builds are compiled and released from [FormCompiler](https://github.com/nodemode-dev/formcompiler) from [`apps/formdepth.json`](apps/formdepth.json); this repo holds the source.

Every installer carries ONNX Runtime, so a first depth map needs only Depth Anything V2 Small's download from the Models page. The other models need PyTorch, which the Models page installs (Model runtime, Install PyTorch); video needs FFmpeg, whose card says how to install it.

## Run it from source

Prefer it in your browser, or want to contribute? Run the web UI straight from this repo.

**Requires:** Node 22.12 or newer, Python 3.12 or newer and git; Rust only for the desktop app.

```sh
git clone git@github.com:nodemode-dev/formdepth.git
cd formdepth
./formdepth_oc_install           # the engine's venv and the window's packages
./formdepth install-ml           # the model runtime: ONNX Runtime and the imaging packages (about 150 MB)
./formdepth install-ml --torch   # PyTorch too, for V2 Base and Large, Depth Anything 3, Video Depth Anything and video masks
./formdepth                      # web UI at http://localhost:5294
```

`./formdepth desktop dev` opens the desktop window instead, after `./formdepth install-desktop`; `./build_app` builds and installs it. `install-ml --index-url <PyTorch index>` picks PyTorch's CUDA or CPU build. Video needs FFmpeg on your PATH (`brew install ffmpeg`, `sudo apt install ffmpeg` or `winget install Gyan.FFmpeg`); `FORMDEPTH_FFMPEG` and `FORMDEPTH_FFPROBE` point at other copies.

On Windows use `formdepth_oc_install.bat` and `formdepth.bat`. The engine listens on http://127.0.0.1:8294 (`FORMDEPTH_PORT` moves it). `./formdepth doctor` checks the toolchain, the installs and the ports.

> [!IMPORTANT]
> **Status:** live. FormDepth is built and released for macOS, Windows and Linux from FormCompiler, and runs from source on all three. See [`CHANGELOG.md`](CHANGELOG.md).

**Contributing:** branch from `main`, keep changes to source here, and leave packaging and releases to FormCompiler. Read [`CLAUDE.md`](CLAUDE.md) first; its laws bind people and agents alike. See [`CONTRIBUTING.md`](CONTRIBUTING.md) and [`AGENTS.md`](AGENTS.md).

## Repository

| Path | What it is |
|---|---|
| `backend/` | FastAPI engine: commands, models, depth, masks, geometry, video, the vendored network code |
| `frontend/` | Vite app: the window, Home, the Depth, Library, Video and 3D modules, the dock |
| `src-tauri/` | The Tauri 2 desktop shell |
| `integrations/` | The FormDepth Link add-on for Blender |
| `setup/` · `skills/` · `agents/` · `docs/` | Scripts behind `./formdepth` · skill packs · the agent manifest · the manual, releasing and README images |

Docs: [`docs/MANUAL.md`](docs/MANUAL.md), [`docs/RELEASE.md`](docs/RELEASE.md), [`docs/NEW_APP.md`](docs/NEW_APP.md) · Agents: [`CLAUDE.md`](CLAUDE.md), [`AGENTS.md`](AGENTS.md) · Changes: [`CHANGELOG.md`](CHANGELOG.md)

<br>

---

## Maintainers

| Maintainer | Role |
|---|---|
| [@nodemode-ai](https://github.com/nodemode-ai) | Owner |
| [@gbarnai](https://github.com/gbarnai) | Co-owner |

Code owners are set in [`.github/CODEOWNERS`](.github/CODEOWNERS).

## License

FormDepth is licensed under the Apache License 2.0 ([`LICENSE`](LICENSE), SPDX `Apache-2.0`). Copyright 2026 NodeAgentc, Inc. Every dependency and every family source is listed in [`NOTICE.md`](NOTICE.md).

Model weights are not part of FormDepth and are not covered by its licence. Each model you download comes under its publisher's own licence, which FormDepth shows before the download; some, such as the larger Depth Anything models, are for non-commercial use only.

<sub>Screenshot content: scikit-image's sample photographs, NASA's astronaut portrait and SpaceX's Falcon 9 launch (both public domain) and the coffee cup and the cat Chelsea (CC0), run through FormDepth 0.8.1 with Depth Anything V2 Small.</sub>
