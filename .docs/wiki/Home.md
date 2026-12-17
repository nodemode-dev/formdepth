# FormDepth

FormDepth is the Form family's depth app. It makes depth maps, masks and 3D from pictures and video on your own computer, with Depth Anything 3 and V2, Video Depth Anything, MoGe-2 and SAM 2.1, and hands the results to Blender, FormSculpt, FormVis and FormVFX. No model ships inside it: each downloads from its publisher when you ask, pinned to one revision and checked by SHA-256. A Python and FastAPI engine on 127.0.0.1 owns every project and runs every command; a vanilla TypeScript window shows the engine's state; a Tauri 2 shell wraps both as a desktop app; an Android shell carries the same engine and window to Android 14 devices. Agents drive the same command catalogue over MCP, and every change they ask for waits for you in the window.

**Current version:** v0.10.0 · **Stack:** Python 3.12 and FastAPI (engine), TypeScript and Vite with no framework (window), Rust and Tauri 2 (desktop shell), Kotlin with Chaquopy (Android shell) · **Platforms:** macOS, Windows, Linux, web (browser, from a checkout), Android (in testing)

## Status at a glance

| Area | State |
| --- | --- |
| Depth maps of pictures, Adjust and Develop, colour maps, presets | Stable, released |
| Masks with SAM 2.1 on pictures | Stable, released |
| Video depth, following a mask through video | Stable on a computer; needs PyTorch and FFmpeg on the person's machine |
| 3D view, relief meshes, point clouds, GLB, PLY and OBJ | Stable, released |
| Hand-offs to Blender, FormSculpt, FormVis and FormVFX | Working; each needs the other app on the same computer |
| Agents over MCP, the command line, the agent dock | Stable, released |
| Desktop apps for macOS, Windows and Linux | Released by formcompiler; `docs/RELEASE.md` says only Linux was run here (AppImage under Xvfb at v0.8.0) |
| Android (Android 14 or later, arm64) | **In testing.** formcompiler's experimental Android job builds the APK and the release index lists `formdepth-0.10.0-android-arm64.apk`; nobody has checked it on a physical device. PyTorch models, video and sends are not available there ([[Android]]) |
| Saving on Android through ACTION_CREATE_DOCUMENT | **Not built.** Export writes into a folder inside the app's own storage; there is no system save sheet yet ([[Android]]) |
| Form extensions | **Not built.** FormDepth has no Extensions menu and FormPortal does not install into it |

## Where to go

| Page | What it covers |
| --- | --- |
| [[User-Manual]] | The user manual, for people using FormDepth: every menu, module, panel and shortcut |
| [[Manual-Home-and-Models]] | Home, the Models page, the model runtime |
| [[Manual-Depth-and-Masks]] | The Depth module: the run bar, presets, Adjust, Masks, Develop, colour maps |
| [[Manual-Library-and-Video]] | The Library and the Video module with its timeline |
| [[Manual-3D-and-Sending]] | The 3D module, Geometry and links, Blender, FormSculpt, FormVis, FormVFX |
| [[Manual-Files-and-Export]] | What FormDepth opens and writes, and where |
| [[Manual-Assistant-and-Agents]] | The agent dock, the Assistant, outside agents and what they may do |
| [[Manual-Settings-and-Keys]] | Every Preferences section, the menus and every shortcut |
| [[Manual-Android-and-Touch]] | FormDepth on Android tablets and phones |
| [[Getting-Started]] | Install, run in development, build, the desktop download and the APK |
| [[Architecture]] | How the engine, the window, the shells and the MCP server fit together |
| [[Engine-and-Commands]] | The engine, the command registry, the guard and the live channel |
| [[Models-and-Runtime]] | The model catalogue, downloads, licences and the optional runtime |
| [[Depth-and-Develop]] | Depth runners, the job worker, memory checks, writers and developing |
| [[Masks-and-Video]] | SAM 2.1 masks, video frames, video depth and tracking |
| [[Geometry-and-Bridges]] | Cameras, normals, meshes and the hand-offs to other apps |
| [[Window]] | The frontend: modules, panels, menus, Preferences, the zero-flash rules |
| [[Desktop-Shell]] | The Tauri shell, the frozen engine, the titlebar |
| [[Agents-and-MCP]] | MCP tools, resources and prompts, the dock, connecting each agent program |
| [[Android]] | The Android shell, how the APK is built, what works and what does not |
| [[Development-Workflow]] | Conventions, the CI checks, branches and pull requests |
| [[Releasing]] | formcompiler, the version sites, the CHANGELOG, the merge-commit flow |
| [[Troubleshooting]] | Known failure modes and their fixes |

## Editing this wiki

The source of truth is `.docs/wiki/` in this repository. Edit pages there on a `docs/*` branch and merge them through a pull request like any other change. The `wiki` workflow (`.github/workflows/wiki.yml`) publishes the folder to the GitHub wiki on every push to main that touches `.docs/wiki/`, and can be run by hand. Direct edits in the GitHub wiki UI are overwritten at the next publish, so keep changes in the repository. The GitHub wiki must have one page created by hand once before the first publish; until then the workflow stops and says so.

The user's own manual inside the app is `docs/MANUAL.md` (Home, Manual, or F1). The [[User-Manual]] pages follow it and bring it up to date with the code. Changing a subsystem's contract means updating its page in the same pull request.

Formatting rules for every page: no emoji anywhere, no em dash (use an interpunct `·`, a comma, a colon or parentheses), versions written `v1.2.3` with dots, times in US Eastern.
