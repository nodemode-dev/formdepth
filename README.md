<p align="center">
  <img src="assets/app-icon/formdepth-256.png" width="128" height="128" alt="FormDepth icon: nested rounded squares in a pink to violet ribbon, receding into the tile">
</p>

<h1 align="center">FormDepth</h1>

<p align="center">
  <b>Depth maps, masks and 3D from your pictures and video, made on your own computer.</b><br>
  Depth Anything 3 and V2, SAM 2.1 and MoGe-2, with results you send to Blender, FormSculpt and FormVis.<br>
  From the FormAI family of apps. Agents use it over MCP. No account.
</p>

<p align="center">
  <img alt="version 0.8.1" src="https://img.shields.io/badge/version-0.8.1-eef0f4?style=flat-square">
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

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: light)" srcset="docs/images/formdepth-editor-light.webp">
    <img src="docs/images/formdepth-editor.webp" width="800" alt="FormDepth with four pictures in the filmstrip: NASA's astronaut portrait beside the depth map Depth Anything V2 Small made of it, side by side, with the Adjust and Masks panels at the right">
  </picture>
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

<table>
  <tr>
    <td width="50%" valign="top"><picture><source media="(prefers-color-scheme: light)" srcset="docs/images/formdepth-3d-light.webp"><img src="docs/images/formdepth-3d.webp" alt="The 3D view: the astronaut picture raised into a relief mesh from its depth map, seen at an angle, with the Shape, Look and Export panels"></picture><br><b>3D</b> · the depth map raised into a mesh or point cloud, exported as GLB, PLY or OBJ.</td>
    <td width="50%" valign="top"><picture><source media="(prefers-color-scheme: light)" srcset="docs/images/formdepth-library-light.webp"><img src="docs/images/formdepth-library.webp" alt="The Library: four pictures of the project, each with its size and one depth map"></picture><br><b>Library</b> · every picture and video of the project, with what has been made from each.</td>
  </tr>
</table>

The pictures are scikit-image's sample photographs: NASA's astronaut portrait and SpaceX's Falcon 9 launch (both public domain), and the coffee cup and the cat Chelsea (CC0), run through FormDepth 0.8.1 with Depth Anything V2 Small.

## What works in 0.8.1

0.8.1 is the first public release, with the owner's icon in place of the stand-in and the agent keys and folder of the MCP fixes. It carries 0.8.0, which was never published on its own.

0.8.0 makes FormDepth ready to install. Every installer now carries ONNX Runtime, so a first depth map needs only Depth Anything V2 Small's download, and the Models page opens with Model runtime: ONNX Runtime, PyTorch, which you install from there (Standard or CPU only) with no restart, and FFmpeg, with the line that installs it and Look again. A model waiting for PyTorch says so, and agents see it all in `formdepth_status` and install PyTorch with `formdepth_runtime_install`, asked every time. Its registry entry is proposed to formcompiler.

0.7.0 handed the whole app to agents, with you in charge. Every operation is an MCP tool named `formdepth_` and the operation (`formdepth_depth_run`, `formdepth_mask_make`, `formdepth_bridge_send_blender`), for Claude Code, Codex, Cursor and Antigravity in the agent dock, from `./formdepth claude` and the others, or registered once with `./formdepth agents install`. Reads go through; every change waits for your answer in the window; a model download and a send to Blender, FormSculpt, FormVis or FormVFX are asked every time, even after you allowed an agent. Agents can look at what they make with `formdepth_view` (a picture, depth map, normal map, mask or overlay as an image, also `./formdepth cli view`), read the manual and the skill packs as MCP resources, and start from three prompts (Picture to Blender, Mask the subject, Check a depth map). A third skill pack, `formdepth-blender`, covers the Blender and FormSculpt hand-offs, and all three pass god-tier-skill-creator's gates, which `agents check` now enforces. The manual is inside the window too: Home's Manual page (F1), with What changed and Releasing beside it.

## 0.6.0

0.6.0 added geometry and the bridges. **MoGe-2** (Small, Base and Large, all MIT) gives depth in metres together with the camera's field of view and a normal for every pixel; any other depth map gets a camera from the picture's focal length (or a 26 mm guess) and normals worked out from its depth. The new **Geometry and links** section of the Depth module shows the shown map's camera, makes OpenGL or DirectX **normal maps** (and the stage gets a Normals view), and sends the result on. **Blender**: the FormDepth Link add-on (its Add-on button saves it; Install from Disk in Blender) brings a send in as a plane of the picture's shape displaced by the depth, a textured relief mesh or a point cloud, with a camera matched to the picture, by Import Latest, by Import Project Item from Blender itself, or live as you send. **FormSculpt**: Send with GoF writes the mesh into FormSculpt's GoF folder and lists it in `gof.json`, so FormSculpt's Blender and Unreal receivers and FormSurface pick it up. **FormVis**: Send as a layer hands a depth map, colour depth, normal map, matte or the picture to FormVis's open document (FormVis asks you first), or leaves the file in FormDepth's hand-off folder when FormVis is closed. Meshes and point clouds now carry the picture as their texture, normals and the camera in GLB, PLY and OBJ, and a mesh can be decimated to a triangle target.

## 0.5.0

0.5.0 added masks. Pick Click or Box in the **Masks** section of the Depth module and click what to keep (Shift-click what to leave out) or drag a box: SAM 2.1 cuts it out in a tenth of a second once it has read the picture, and you keep it, redo it, grow, feather or invert it. Show the depth of the subject or the background alone, and Develop, Export and 3D write only that part: masked 16-bit PNG and TIFF, EXR with no data outside, colour PNGs with the mask as their alpha, and meshes and point clouds of the subject. In the **Video** module you draw a mask on a paused frame and Follow it through In to Out, with SAM 2.1's memory when the torch runtime is installed, and export the depth video or sequence of the masked part; the timeline gets a Mask track. Masks go to FormVFX as mattes, and a followed mask as a matte sequence. **Video Depth Anything Small** joins the Video module for depth that holds steady from frame to frame. Every SAM 2.1 and Video Depth Anything model in the catalogue is free to use (Apache-2.0).

0.4.0 made the studio: the workspace becomes four modules in one window, switched from the top bar or with Ctrl or Cmd and 1 to 4, laid out the way FormLit's and FormTools' are, with folding, reorderable sections and sliders you can type into.

- **Depth** has a navigator, twelve presets and the depth maps on the left; the stage with Depth, Picture, Wipe and Side under it; and on the right **Adjust** (smoothing that keeps edges, near and far points, gamma, contrast, brightness, levels, invert), **Develop and send** (write the adjusted map again from the run's raw values, also through the nineteen Default colour maps or every map once, as Upgraded-Depth-Anything-V2 did), the colour maps in a Default nineteen and a Full list, the histogram and Export.
- **Library** is a grid of the project's pictures and videos with a filter, a sort and a size slider.
- **Video** plays a clip beside its depth with a FormVFX-style transport and timeline: timecode, in and out points, scrubbing, picture and depth tracks and a cached-frame bar. It runs depth over the range, steadied from frame to frame so it does not flicker, and exports a depth MP4 (grey or through a colour map), a 16-bit or 8-bit PNG sequence or EXR frames. Video needs FFmpeg, which you install; FormDepth never bundles it.
- **3D** raises the shown map, or the video's current frame, into a relief mesh, a wireframe or a point cloud you can turn about, coloured from the picture, the colour map or grey, and writes GLB, PLY or OBJ, in metres from the metric models.
- **FormVFX, both ways:** send a depth map, a colour map, the picture or a whole depth sequence into the open FormVFX composition (FormVFX asks you first), and take FormVFX's finished renders back into the project to give them depth.

**Models** on Home lists eighteen models from their publishers' Hugging Face repositories, each pinned to one revision and checked by SHA-256: Depth Anything V2 Small (on ONNX Runtime, no PyTorch needed), the Depth Anything 3 family (Small, Base, Large 1.1, Mono Large, Metric Large in metres), Video Depth Anything Small, MoGe-2 Small, Base and Large (metres, camera and normals) and SAM 2.1 Tiny and Base Plus (ONNX for pictures, PyTorch for following through video) are free to use; V2 Base and Large, DA3 Giant 1.1 and Nested Giant Large 1.1 are CC BY-NC 4.0 and download only after you tick their licence box. Downloads resume after a stop and keep nothing that fails its hash.

Drop pictures or videos anywhere on the window and the **workspace** keeps them in a strip, makes each one's depth map with the model you pick, and shows it on a canvas you can zoom and drag: depth, picture, a wipe between them or the two side by side, in any of 170 colour maps, with a histogram. Each map is written as a 16-bit PNG from 0 to 65535 and a float32 TIFF from 0 to 1, and on request an 8-bit PNG, a colour PNG or an EXR of the model's own values (metres for the metric models). Paths in any language work. The same runs are commands: `./formdepth cli depth run photo.jpg --model da3-small` writes the files beside the picture without opening the window, and an agent can do all of it over MCP except accept a licence. [`docs/MANUAL.md`](docs/MANUAL.md) walks through each part.

Masks, geometry and the other apps arrive in the versions that follow:

| Version | What it brings |
| --- | --- |
| 0.1.0 | the starting point: the Form app template made into FormDepth, with its name, ports, identifier, licence and icon |
| 0.2.0 | the Form look: Home, Preferences on its wire, sixteen themes including AMOLED Black, the menu fix |
| 0.3.0 | the model catalogue and depth on pictures: Depth Anything V2 and 3, 8-bit, 16-bit, float TIFF and EXR output, 170 colour maps |
| 0.4.0 | the studio: Depth, Library, Video and 3D modules, adjustments and developing, video depth and export, relief meshes and point clouds, FormVFX both ways |
| 0.5.0 | SAM 2.1 masks on pictures and through video, masked depth, video and 3D, mattes for FormVFX, Video Depth Anything |
| 0.6.0 | MoGe-2 geometry and normals, cameras and normal maps, textured meshes, the Blender add-on, the FormSculpt and FormVis hand-offs |
| 0.7.0 | every operation as a `formdepth_` MCP tool with consent, asked every time for downloads and sends, `formdepth_view`, resources and prompts, three skill packs, the manual inside the window |
| 0.8.0 | release readiness: every installer carries ONNX Runtime, PyTorch installed from the Models page, the Model runtime and FFmpeg cards, the formcompiler entry |
| 0.8.1 | the owner's icon, the agent key and agent folder, and the first public release (this version) |

## Quick start

**From a release:** install FormDepth from its macOS disk image, Windows installer, AppImage, deb or rpm, open it, and download Depth Anything V2 Small on the Models page: every installer carries ONNX Runtime, so that is all a first depth map needs. The other models need PyTorch, which the Models page installs (Model runtime, Install PyTorch) with a Python of the version its card names; video needs FFmpeg, whose card says how to install it.

**From a checkout:** Node 22.12 or newer and Python 3.12 or newer; Rust only for the desktop app.

```sh
git clone https://github.com/nodemode-dev/formdepth.git
cd formdepth
./formdepth_oc_install    # the engine's venv and the window's packages
./formdepth install-ml    # the model runtime: ONNX Runtime and the imaging packages (about 150 MB)
./formdepth install-ml --torch   # PyTorch too, for V2 Base and Large, Depth Anything 3, Video Depth Anything and video masks
./formdepth               # the window at http://localhost:5294
```

`install-ml --index-url <PyTorch index>` picks PyTorch's CUDA or CPU build. Video needs FFmpeg on your PATH (`brew install ffmpeg`, `sudo apt install ffmpeg`, or `winget install Gyan.FFmpeg`); `FORMDEPTH_FFMPEG` and `FORMDEPTH_FFPROBE` point at other copies. On Windows use `formdepth_oc_install.bat` and `formdepth.bat`. `./formdepth doctor` checks the toolchain, the installs and the ports.

| Service | Address | Notes |
| --- | --- | --- |
| Window | http://localhost:5294 | Vite, this computer only; `./formdepth frontend` alone |
| Window preview | http://localhost:5295 | `npm run preview` in `frontend/` after a build |
| Engine | http://127.0.0.1:8294 | `FORMDEPTH_PORT` moves it; `./formdepth backend` alone |

The desktop app: `./formdepth install-desktop` (PyInstaller, the Rust and Tauri check, and the ONNX model runtime the frozen engine carries), then `./formdepth desktop dev` to run it or `./build_app` to build and install it. The icons in `src-tauri/icons` are a stand-in made from `assets/formdepth_mark.svg`.

## Built for agents

```sh
./formdepth mcp                       # the MCP server on stdio
./formdepth cli help                  # the command line over the same catalogue
./formdepth cli depth run PICTURE...  # depth maps beside the pictures, no window needed
./formdepth cli view ITEM --kind depth --result ID   # a project picture, map or mask as an image file
./formdepth claude | codex | cursor | antigravity    # start an agent here with the server attached
./formdepth agents install [--dry-run]   # register the server with Claude Code, Codex, Cursor and Antigravity
./formdepth agents sync | check       # write or check agents/manifest.json, the command reference and the mirrors
```

A checkout already names the server for Claude Code ([`.mcp.json`](.mcp.json)), Cursor ([`.cursor/mcp.json`](.cursor/mcp.json)), Codex ([`.codex/config.toml`](.codex/config.toml)) and Antigravity ([`.agents/mcp_config.json`](.agents/mcp_config.json)). Three skill packs live in [`skills/`](skills): `formdepth-harness`, for changing this code, `formdepth-driving`, for using the running app, and `formdepth-blender`, for the Blender and FormSculpt hand-offs; the driving pack's `references/command-catalogue.md` lists every tool and command and is written by `agents sync`. The server offers the manual, the changelog and the operating packs as `formdepth://` resources and three prompts. The agent dock in the window runs a terminal and the agent programs beside the workspace, each tab connected to this engine. Refusals carry codes an agent can act on: `licence_not_accepted`, `model_not_installed`, `runtime_missing`, `flat_map`, `ffmpeg_missing`, `formvfx_not_running`. While it runs, the engine says where it is in `engine.json` in its data folder, which is how FormVFX and agents find it.

## What FormDepth sends over the network

Nothing. It has no account, no telemetry and no update check, and the engine listens on 127.0.0.1 only. When an agent program is missing, the dock shows the line that installs it and never runs it. The one exception is a model you choose to download: when you press its Download (or an agent asks and you allow it), FormDepth fetches its files from the publisher's Hugging Face repository at the pinned revision and checks each against its SHA-256. A your-choice model is never fetched before you accept its licence. The FormVFX, FormVis and FormSculpt links talk only to those apps on this computer, at 127.0.0.1, and the Blender add-on only to FormDepth on this computer.

## Under the hood

- **Window:** vanilla TypeScript and Vite, no framework; colours, spacing and layers from one tokens file, dark by default. Modules register themselves; the 3D module uses three.js, loaded the first time it is shown.
- **Video:** FFmpeg and FFprobe, found on your computer and run as separate programs; frames are read once into the project.
- **Engine:** Python and FastAPI, bound to 127.0.0.1; every route that changes something needs the window's key.
- **Desktop:** a Tauri 2 shell that starts the frozen engine beside the window.
- **Commands:** a registry in `backend/app/cmd/`; a command is a module that registers itself.
- **Models:** the catalogue, store, downloads and licence record in `backend/app/models/`; the runners, writers and job queue in `backend/app/depth/`; masks in `backend/app/masks/`. Depth Anything 3's, V2's, Video Depth Anything's and SAM 2's network code is vendored unchanged in `backend/vendor/` with its Apache-2.0 licence, so no GPL package enters the engine.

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

0.8.1, the first public release. It runs from source on macOS, Linux and Windows, and desktop builds come from formcompiler (the Linux bundles were built and run from a fresh clone at 0.8.0; macOS and Windows are built by formcompiler). Releases are made by the family's compiler from [`apps/formdepth.json`](apps/formdepth.json), never by this repository.

## Licensing

Apache-2.0, see [LICENSE](LICENSE). Copyright 2026 NodeAgentc, Inc. Every dependency and every family source is listed in [NOTICE.md](NOTICE.md).

Model weights are not part of FormDepth and are not covered by its licence. Each model you download comes under its publisher's own licence, which FormDepth shows before the download; some, such as the larger Depth Anything models, are for non-commercial use only.
