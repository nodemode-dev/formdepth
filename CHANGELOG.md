# Changelog

Every release of FormDepth, newest first. Each section is the release notes formcompiler publishes: what changed for the person using the app, then what changed for developers.

## 0.11.2

25 December 2026. Your depth maps, masks and project file are kept with more care, and video depth, exported 3D and metres are right in more cases.

### Added
- Depth maps says "focal length guessed" beside the metres of Depth Anything 3 Metric Large when the file does not say its focal length, as with screenshots and videos. A 26 mm lens is assumed then, and every distance can be off by the same factor.
- A narrow Black point and White point range looks stepped on the stage. Adjust now says that this is only the 8-bit preview and that the written files are not stepped.

### Changed
- Stop, while a mask is followed through a video, discards the unfinished track and keeps the earlier one. Before, following a mask again deleted the earlier track first.
- Video's Export says what its EXR frames hold: float values rebuilt from the run's 16-bit sequence and cut to its range, not the model's own numbers. The files are the same as before.

### Fixed
- Removing a picture or video that has depth maps or masks asks first and says that it cannot be undone, and so does clearing a project that has any. Before, one click deleted everything made from it.
- A damaged project file is kept as `project.json.unreadable` and FormDepth says so. Before, the Library was empty without a word, and the next change wrote over the file.
- A project file that cannot be read for a moment, because another program holds it, is left alone, and the project comes back by itself.
- Videos up to 8 GB can be dropped on the window or chosen. Before, everything over 200 MB was refused.
- Video depth with Steadying at 0 no longer flickers: each frame's scale is still matched to the one before.
- A video depth run that fails no longer leaves its working files, often gigabytes, in the project.
- GLB, PLY and OBJ files have the right normals when Adjust or Near is white changed the shape. Before, they could be lit from the wrong side.
- A video started in the Depth module counts its frames until it is done. Before, the bar said it was done after the first one.
- When a picture in a batch fails, the reason is shown and the bar says how many failed.
- Develop with Grey chosen writes a grey Colour PNG. Before, it used another colour map.
- Grey works in the run bar's Colour PNG, in a video's MP4 through the colour map and in 3D coloured by the map. Before, FormDepth answered that there is no colour map gray.
- The 3D module turns a photo the way its depth map is turned, in every web view.
- When a model moves to a newer revision, the older files are removed once the new ones are downloaded and checked.

For developers:

- `GET /api/project` has `damaged`: empty, the name of the file that was kept, or `project.json` while it cannot be read. `backend/app/core/aside.py` does the renaming.
- `POST /api/project/items` streams to a temporary folder in the project; the limit follows the file's ending.
- A video result made by Depth Anything 3 Metric Large has `extra.focalGuessed`.
- The words of `mask.stop` and `video.export` changed; the driving pack follows.

## 0.11.1

A small fix: right-click no longer brings up the browser's menu.

### Fixed
- Right-clicking the window no longer opens the browser's menu (Back, Refresh, Save as, Print). Text fields and the terminal keep Cut, Copy and Paste.

For developers:

- `frontend/src/ui/browser-menu.ts` is the family's shared file, called first in `main.ts`.

## 0.11.0

The window works the way the other Form apps do, the agent dock's tour shows only once, and one command starts the MCP server.

### Added
- The menu bar takes the keyboard on Linux and Windows: Alt goes to it, Alt with a letter opens that menu, F10 opens File, and typing jumps to a row.
- The Commands menu is in groups (Depth, Masks, Models, Video and so on) that open beside it. In a narrow window, menus that do not fit are under More.
- Preferences can be dragged by its title and opens where you left it. Up, Down, Home and End move through its sections, and a narrow window keeps the section list as icons.
- Show Agent Dock Tour Again, in Preferences, Agents and in the Window menu.
- Home's side panel: double-click its edge for the first width, or use the arrow keys on it.
- `./formdepth run mcp` starts the MCP server, the same words in every Form app, and `./formdepth run mcp --check` says in one line how many tools it offers. `./formdepth mcp` still works.

### Changed
- The agent dock's tour comes by itself only the first time you open the dock. Done, Skip or closing the dock ends it for good, also after a restart or an update.
- Every list you pick from (models, providers, sorting) is FormDepth's own, in the theme's colours, with a search field when it is long.
- Preferences has the family's gear, at the end of the top bar.
- The theme, the side panel's width and the other choices kept in the window stay when FormDepth starts on another port.
- Home greets you, and has a button for your agent.

### Fixed
- Windows: two ways a start could hang are closed. The engine no longer asks a Windows service (WMI) that may never answer, and nothing it loads or starts can wait on the pipe to its window, which stopped FormWav on one PC. Neither was reported for FormDepth. When a start takes longer than 30 seconds, the log says at which step.
- Opening Preferences no longer reads your saved keys from the system keychain, so no password question comes up. A key is read only when it is used.

For developers:

- `backend/engine_start.py` is the family's start file. `agents/manifest.json` has `mcp.launch`, written by `./formdepth agents sync`.
- `backend/app/core/key_index.py` answers key status from `keys.json` (names and last four characters); `backend/app/core/window_flags.py` keeps the tour's mark behind `/api/window/flags`; `src-tauri/src/window_store.rs` keeps the page's storage.
- Menus are `popup.ts` and `menu-rows.ts`, lists `dropdown.ts`, in `frontend/src/ui`; `data-native` keeps a select as the system draws it.
- The checks keep pip's downloads between runs.

## 0.10.0

FormDepth comes to Android, gains a menu bar and its own titlebar, language model providers with an Assistant, and OpenCode, Grok Build and Ollama in the agent dock.

### Added
- FormDepth for Android (Android 14 or newer, 64-bit Arm): the same window and engine, on tablets, Samsung DeX, Chromebooks and phones. Download Depth Anything V2 Small and SAM 2.1 from the Models page, make depth maps and picture masks, develop them, make normal maps, meshes and point clouds, and turn them in the 3D view; the models run in the window, on the device's graphics where its WebView offers WebGPU and on its processor otherwise, and the results are the same project files as on a computer. Add pictures, also shared from other apps, and use the Assistant. On a wide screen with a mouse it is the desktop layout; on tablets and phones the menus and buttons are larger. The PyTorch models, video and sending to other apps are not available on Android, and FormDepth says so. The agent dock there has the Assistant, Ollama by its address, and Claude Code, Codex, OpenCode and Grok Build when they are installed in Termux.
- A menu bar: File, Edit, View, Depth, Video, Commands, Window and Help, made from FormDepth's one list of commands, with their shortcuts. It replaces the single menu button.
- On Linux and Windows, FormDepth's own titlebar: the menus inside it, the name in the middle, minimise, maximise or restore and close at the right, drag to move, double-click to maximise, and resize from every edge. On Linux, Preferences, General, "Use the desktop's titlebar" gives the window your desktop's titlebar instead, with the menus in a row under it.
- On macOS the menus are in the menu bar at the top of the screen, and never in the window.
- Preferences, Providers: choose a language model from OpenCode, OpenCode Go, Anthropic, OpenAI, xAI, Google, OpenRouter, Ollama, LM Studio, or a provider of your own, with its address, model (typed, or picked from the provider's list) and key. Keys stay in the system keychain, or encrypted in a file only you can read where there is none, and go only to their own provider.
- The Assistant: once you turn it on in Preferences, Providers, an Assistant tab in the agent dock (and Window, Assistant) lets the model you chose work through FormDepth's own commands. It is off until you turn it on.
- OpenCode and Ollama in the agent dock, with Install buttons and Install commands; an OpenCode tab is connected to FormDepth with a key of its own, an Ollama tab runs the model chosen for Ollama. `./formdepth agents install` also sets FormDepth up for OpenCode.

### Changed
- Grok is now called Grok Build everywhere, after xAI's name for its coding agent.

### Fixed
- Windows: freezing the engine with `formdepth.bat` passed two of its data folders as one argument; they are separate again.

For developers:

- Android: `android/` (FormPDF's Kotlin and Chaquopy shell, minSdk 34, `ai.nodemode.formdepth`), `backend/formdepth_android.py`, `backend/requirements_android.txt` and `setup/build_android`, which writes `release-dist/formdepth-0.10.0-android-arm64.apk` with its own third-party notices. The family's shared `Termux.kt`, `EngineProvider.kt` (engine discovery, C9) and `SecretKey.kt` are copied unchanged but for the package line. ONNX Runtime, OpenCV and PyTorch have no Android build for Python 3.13: the ONNX runners hand each session run to the window (`app/depth/window_infer.py`, `/api/infer`, `frontend/src/ui/infer.ts` with onnxruntime-web 1.31.1, MIT) and keep the engine's pre- and post-processing and save path, OpenCV's calls go to FormDepth's own stand-in `app/android/shims/cv2.py` (Android only), and the PyTorch models, video and hand-offs refuse with `not_on_android:`. onnxruntime-web's WebAssembly file (about 29 MB) is in every build's window folder and loaded only on Android.
- Keys go through the family's shared key store, `backend/app/core/form_secrets.py`; `keyring` and `cryptography` are now engine requirements. Providers live in `backend/app/services/providers.py` and `providers.json`, changed only through `/api/providers` with the window key; `POST /api/assistant` runs the MCP tools for the Assistant.
- The menu bar is `MENUS` in `frontend/src/ui/menubar.ts` (the old `menu.ts` is gone); the shell's `titlebar.rs` builds the window's frame and the macOS menu bar (`titlebar_get`, `titlebar_set`, `menu_set`). OpenCode and Ollama are registered with the shared finder at run time; the shared dock module and finder are unchanged.
- New interface text is in `frontend/src/ui/suite-strings.ts`. FormDepth ships in English only.

## 0.9.1

The Depth bar keeps every file choice within reach in a narrow window or at a larger interface size.

### Fixed
- In a window narrower than about 1300 px, or at a larger interface size, the Depth bar's file choices (16-bit PNG, Float TIFF, 8-bit PNG, EXR, Colour PNG) were cut off at the end and the last ones could not be ticked. They now fold into a Files button that shows how many are ticked and opens them as a menu, by mouse or keyboard (Escape closes it). Narrower still, the bar drops its Model and Size labels, then shows Get models, All pictures, Make depth and Stop as icons with tooltips, so it fits even a 360 px window at 150%.
- The dock's Install buttons look like the window's other buttons (shared dock 2.3.1).

For developers:

- The run bar is a container (`ws-bar`) and its steps are container queries at 1295, 940, 740 and 420 px, so they follow the interface size (CSS zoom or page zoom); the Files menu is the chip group itself, so there is one state and one stored list.

## 0.9.0

Grok joins the agents, every agent program has an Install button, Windows starts each of them safely, and the window gets an interface size, 26 themes and an About.

### Added
- Grok is the fifth agent program, beside Claude Code, Codex, Cursor and Antigravity: a Grok tab in the agent dock, connected to FormDepth with a key of its own, and `./formdepth grok` in a terminal.
- Install buttons: a program that is not on this computer gets an Install button in the dock, and the commands menu has Install Claude Code, Codex, Cursor, Antigravity and Grok. One click runs the maker's own install command in a dock tab, with the command shown, and the dock opens the program when it is done. The dock now opens on Claude Code.
- Interface size in Preferences, Appearance: 75, 90, 100, 110, 125 or 150%, or your own from 50 to 200%. Ctrl or Cmd with `=`, `-` and `0`, and Zoom In, Zoom Out and Actual Size in the commands menu, change it anywhere in the window. The desktop app uses the window's own page zoom, so text stays sharp, and the size is applied before the window first shows.
- 26 themes: FORM-DARK, Paper, Mist, Sage, Blossom, Graphite, Dusk, Fjord, Aurora and Cocoa join the sixteen, six of them light. A new window starts on FORM-DARK with FormDepth's red orange accent, `#ff5e3d`, now first among the accent colours. If you chose a theme or accent before, you keep it, and every new theme is there to switch to.
- Text on the accent colour (primary buttons, the active tab and segment) turns black or white, whichever reads on that accent.
- About FormDepth, in the commands menu, shows the version, the maker and the licence.
- Linux AppImage: FormDepth adds itself, with its icon, to your applications menu on first start. A message in the status bar says so, with a Remove button, and Preferences, General has "Add to the applications menu (AppImage)" to turn it off at any time.

### Fixed
- Windows: the shared program finder is the family's 1.2.0. The one FormDepth had (1.0.1) handed any `.cmd` or `.bat` program to the command interpreter with its words unchecked; now an npm, pnpm or bun program starts without the interpreter, and any other batch file only with words the interpreter passes unchanged. This is a safety fix.
- Windows: Claude Code, Codex and Chat start when the command interpreter would have refused or changed their words. The MCP connection is always passed in a private file, never as text on the command line; the instructions go in a file when needed; spaced paths use their short names; and a first prompt the interpreter would read is typed into the tab once the program is ready. `./formdepth claude` and `codex` do the same.
- Windows: the terminal tab starts your shell when `COMSPEC` is quoted, spaced or missing, in a folder whose path has spaces.
- Windows: the installer ends a running FormDepth engine before it replaces or removes its files, so an install over a running FormDepth no longer stops with a file error.
- Linux AppImage no longer crashes at start on Wayland desktops; it uses the system's Wayland libraries when present; FORMDEPTH_BUNDLED_WAYLAND=1 keeps the AppImage's own copies; deb, rpm and Flatpak are not affected.
- AMOLED Black is true black on every background and panel.
- A prompt sent to a Claude Code tab that is already running arrives whole, even with several lines; the first terminal after an install is Terminal 1 again; the dock and the outside agents dialog speak of your pictures and project, not notes; the Home side panel shows "by nodemode.ai" in full.

For developers:

- `backend/app/services/agent_lookup.py` is the family's finder 1.2.0 byte for byte (`83cce4f6...b5bfd911b`); `agents check` holds it to `LOOKUP_HASHES`, every family version recorded. `batch_words.py` is gone.
- `frontend/src/dock/` is the shared dock module 2.3.0 (`DOCK_VERSION` checked); `grok` is in the recorded tab list; the engine's terminal contract is 2.3.0.
- `POST /api/agents/install {kind, cols, rows}` (window key) opens the install tab from `agent_lookup.install_argv`; the adapter gives `install(kind, {cols, rows})`.
- A Grok tab works in `agent-tabs/grok` with the `formdepth_tab` entry in that folder's `.mcp.json` (0600, other entries kept, taken out on close); `FORMDEPTH_GROK_BIN` overrides the program.
- Tabs and Chat pass `--mcp-config` a private file in `agent-tabs/files/` (0700 folder, 0600 file), removed when the tab closes or Chat stops; Chat still sends every message as stream-json on standard input.
- `src-tauri/windows/hooks.nsh` (NSIS pre-install and pre-uninstall `taskkill /F /T /IM formdepth-engine.exe`), `src-tauri/src/system_wayland.rs`, `src-tauri/src/desktop_entry.rs` (`desktop_entry_status`, `desktop_entry_set`) and `src-tauri/src/ui_scale.rs` (`ui_scale_get`, `ui_scale_set`, applied on page load) are the family's modules, with their commands in `build.rs` and the capability.
- `frontend/src/ui/ui-scale.ts` is the family's file; the readable text colour on the accent is `--accent-contrast` (`--accent-ink` already names accent-tinted text here) and `--text-on-accent` follows it. The theme table in `index.html` holds the 26 profiles in the order of `theme-profiles.ts`; the storage shape is unchanged.
- The README carries the family's Live status badge, now a version site with the version badge. formdepth-harness is pack 0.9.0.

## 0.8.3

A depth run can no longer run the computer out of memory.

### Fixed
- Before a depth run starts, FormDepth works out how much memory it needs and refuses it if the computer cannot spare that, naming the largest input size, or for Video Depth Anything the longest range, that fits. Before, a large input size or a long video range could fill a Mac's memory until the whole computer stopped answering.
- On a Mac, PyTorch keeps to its recommended share of memory, so a run the check misses stops with an out-of-memory message instead of slowing everything else.

For developers:

- `depth/memory.py` estimates a run's peak and `service.fits` refuses with `input_too_large` or `range_too_long` at `jobs.submit`, in `service.estimate` and before Video Depth Anything loads a frame; on CUDA it does not apply. `app/__init__.py` sets `PYTORCH_MPS_HIGH_WATERMARK_RATIO=1.0` unless set. `FORMDEPTH_MEMORY_GUARD=off` turns the check off.
- `depth.run` tells agents what `input_size` and a long `last` cost; formdepth-driving (pack 0.8.3) lists both refusals.

## 0.8.2

The README for a released app. Nothing in the app changed.

For developers:

- The README has the Form family layout: the icon for dark and light, the release badge, Download through formai.tools for macOS, Windows and Linux, a hero and four features with dark and light screens, and the family's sections through Maintainers and License. The version history it carried is here in the CHANGELOG.
- `.github/CODEOWNERS` names both owners.

## 0.8.1

FormDepth's first public release, with the owner's icon and safer agent access. It carries 0.8.0, which was never published on its own: every installer makes a depth map with ONNX Runtime and adds PyTorch from the Models page when you ask.

For the person using it:

- FormDepth has its own icon: nested rounded squares in a pink to violet ribbon, receding into the tile. It shows in the Dock or taskbar, on the splash, on Home and as the window's tab icon, in place of the stand-in.
- Agents: the window's own key stays in the window. An agent outside FormDepth gets a key that works only for the MCP server, and the files it reads or writes stay inside the agent folder, where it never replaces a file.
- Agents: a question asking you to allow a change waits 90 seconds, holds at most four at a time, shows every argument in full and offers Always for one tool.

For developers:

- `agent.token` is good for `/mcp` only; the command line and the Blender add-on use it. The launcher's one-time code is forgotten once the window claims its key.
- Every MCP tool declares a title and the four hints; an unknown argument, or a path argument that is empty, not text or not a full path, is a tool error. `formdepth_folders` names the agent folder.
- The six icon originals are in `assets/app-icon/source/`; `src-tauri/icons`, `assets/` and `frontend/public/formdepth-icon.png` are made from them, and the stand-in SVG marks are gone (see `src-tauri/HASHOUT_LOG.md`).
- `apps/formdepth.json` is in state `live` and `apps/products-row.json` in status `available`, as formcompiler's and the site's copies are for the launch.

## 0.8.0

FormDepth is ready to install: every installer makes a depth map on its own, and adds PyTorch when you ask.

For the person using it:

- Every installer carries ONNX Runtime and the imaging packages, so a first depth map needs only Depth Anything V2 Small's download (99 MB). Before this, an installed FormDepth could not make any depth map.
- The Models page starts with Model runtime: ONNX Runtime, PyTorch and FFmpeg, each saying whether it is ready.
- Install PyTorch from that page, Standard or CPU only (smaller, for computers without an NVIDIA card). It goes in FormDepth's data folder with a Python of the version the card names, and FormDepth uses it at once, with no restart. Cancel keeps what arrived.
- FFmpeg's card shows where it was found, or the line that installs it, and Look again finds a copy installed while FormDepth runs, including through winget, Scoop, Chocolatey, MacPorts and snap.
- A model waiting for PyTorch says so on its card and in the run bar and Video's run panel, and running it opens the Models page instead of failing.
- Every message about a missing runtime now says what to do in an installed app, not a terminal command.

For developers:

- `install-desktop` installs `requirements-ml.txt`; the freeze excludes `torch`, `torchvision` and `scipy` and packs the whole standard library and the engine's packages whole (`backend/freeze_hooks/hook-app.py`), plus `requirements-torch.txt` and the engine's pins; the frozen `--selfcheck` fails without the ONNX tier.
- `runtime.install` (asked every time, `openWorldHint`) and `runtime.cancel`; `runtime` events; `depth.runtime` adds `how`, `frozen` and `python`; `model.list` adds `needs` and `runtimeReady`; `formdepth_status` adds `ready`.
- An installed engine appends `runtime/py3NN/.../site-packages` in its data folder to `sys.path`.
- ONNX Runtime 1.31.0, the version formcompiler carries an Intel Mac wheel of.
- `app_python` takes the machine's `python3` first, so a release is frozen with the registry's Python; `install_backend.bat` matches.
- `doctor` and `doctor.bat` check the model runtime, PyTorch and FFmpeg.
- `apps/formdepth.json` builds OpenCV without FFmpeg on macOS as FormVis does, and is proposed to formcompiler; `docs/RELEASE.md` says what a release carries; the icons note is corrected.
- The driving pack installs PyTorch with `formdepth_runtime_install` and reads `ready`; the harness pack says where each requirement list ends up.

## 0.7.0

Agents can do everything FormDepth does, and you stay in charge.

For the person using it:

- Claude Code, Codex, Cursor and Antigravity reach every operation, from the agent dock, from `./formdepth claude` and the others, or anywhere after `./formdepth agents install`.
- Reading never asks. Every change waits for your answer in the window. A model download and a send to Blender, FormSculpt, FormVis or FormVFX are asked every time, with Deny and Allow once only, even after you allowed an agent; FormDepth says so in the box.
- Agents can look at what they make: a picture, depth map, normal map, mask or mask overlay as an image.
- Three ready-made jobs for agents: Picture to Blender, Mask the subject, Check a depth map.
- Home has a Manual page (F1, or Manual in Search Commands): this manual, What changed and Releasing, with a contents column you can search.
- Blender's FormDepth panel names what was brought in last.

For developers:

- MCP tools are `formdepth_` and the operation (`depth.run` is `formdepth_depth_run`); `formdepth_view` is a seventh fixed tool returning image content; `formdepth_status` adds `asks_every_time` and project counts; `openWorldHint` marks the download and the tools that reach other apps.
- `asks=True` on a command (model.download and the four sends) asks the person every time; an every-time question offers no Always and no standing choice answers it.
- MCP resources (`formdepth://docs/...` and the operating packs' skills) and prompts (`picture_to_blender`, `mask_subject`, `check_depth`).
- `./formdepth cli view`; `/api/docs/{manual,release,changelog}`, packed into the freeze.
- A third skill pack, `formdepth-blender`, installed and checked with the driving pack; all three pass god-tier-skill-creator's validator, and `agents check` now fails tag-shaped markdown and descriptions without a use or trigger cue in their first 200 characters.
- CI drives the MCP server with the harness's smoke script.
- The Chat tab's note, AGENTS.md and the Cursor rule speak of the project and the new names; the manual, the release steps, the README and CLAUDE.md were brought up to date.

## 0.6.0

FormDepth makes geometry with a camera and normals, and hands it to Blender, FormSculpt and FormVis.

For the person using it:

- MoGe-2 Small, Base and Large join the Models page, free to use (MIT): depth in metres with the camera's field of view and a normal for every pixel. They need the torch runtime.
- Geometry and links, a new section in the Depth module: the shown map's camera (from MoGe-2, the picture's focal length, or a 26 mm guess), Make for an OpenGL or DirectX normal map from the model's normals or from any depth map, and sends to Blender, FormSculpt and FormVis, each with its status.
- The stage has a Normals view.
- Blender: the FormDepth Link add-on (the Add-on button saves it) brings a send in as a plane of the picture's shape displaced by its depth, a textured mesh or a point cloud, with a camera matched to the picture and the render size set to it. Import Latest, Import Project Item (choose any picture and depth map from Blender), and Live, which brings each send in as it arrives.
- FormSculpt: Send with GoF writes the mesh into FormSculpt's GoF folder for Blender, Unreal, FormSurface or any app, and FormSculpt's own receivers take it from there.
- FormVis: Send as a layer gives FormVis the depth map, the colour depth, the normal map, a mask's matte or the picture; FormVis asks you, or the file waits in FormDepth's hand-off folder.
- 3D export: the picture as a GLB mesh's texture, normals, the camera in the file, and a triangle target to bring a mesh down.

For developers:

- `backend/app/geometry/`: `camera.py`, `normals.py`, `decimate.py` (vertex clustering), and `build.py`, the one builder for exports and bridges; `writers.py` writes GLB with texture, normals and a glTF camera, PLY with normals, texture coordinates and intrinsic comments, OBJ with `vt` and `vn`.
- `backend/app/depth/moge_runner.py`; `DepthResult.normals`, saved as `normals.npy`; MoGe-2 at 74fbce0 vendored unchanged with FormDepth's own `utils3d_moge` and `huggingface_hub` stand-ins; SciPy 1.18.1 joins the torch runtime.
- New commands: `depth.camera`, `depth.normals`, `bridge.send_blender`, `bridge.blender_latest`, `bridge.send_formsculpt`, `bridge.formsculpt_status`, `bridge.send_formvis`, `bridge.formvis_status`; `geometry.export` gains `decimate`, `normals`, `texture` and `camera`. 44 commands.
- Routes: `/api/integrations/blender` (the add-on as an extension zip) and a result's normal map as an 8-bit PNG.
- `integrations/blender/formdepth_link/`, a Blender 5.2+ extension, and its own HASHOUT log; both freeze scripts pack it and the geometry shims.
- The window: `links-panel.ts`, a Normals mode in the viewer, the 3D export's new choices; the FormVFX section ignores other apps' bridge events.
- The MCP instructions name the geometry and bridges; the driving pack gains `geometry-and-bridges` and the harness pack `add-bridge`.

## 0.5.0

FormDepth cuts out what you click with SAM 2.1, follows it through a video, and writes depth, video and 3D of the subject or the background alone.

For the person using it:

- Masks in Depth: pick Click or Box in the Masks section, click what to keep (Shift-click what to leave out) or drag a box, and the mask shows at once. Keep it, replace it, rename it, grow, feather or invert it. Show the depth of the Whole picture, the Subject or the Background.
- Develop and 3D follow that choice: masked 16-bit PNG and TIFF are 0 outside the mask, EXR holds no number there, colour files carry the mask as their transparency, an alpha matte is written beside them, and 3D shows and writes only the masked part. Fit stretches the depth range over the subject.
- Masks in Video: draw a mask on a paused frame and Follow it through In to Out. With the torch runtime and a SAM 2.1 video model it uses SAM 2.1's memory; without, it masks each frame again from the last, which drifts more. The timeline gains a Mask track, and Export writes the depth video or sequence of the masked part.
- FormVFX takes masks as mattes, and a followed mask as a matte sequence, from both modules.
- Video Depth Anything Small joins the Video module for depth that holds steady from frame to frame.
- The Models page lists SAM 2.1 Tiny and Base Plus (for pictures, on ONNX Runtime), their video versions (PyTorch) and Video Depth Anything Small, all free to use.
- The Library counts masks and sorts by them; Home describes masks as part of this version.
- A project in a moved data folder finds its depth maps again; the command line no longer leaves a `raw.npy` beside your pictures.

For developers:

- `backend/app/masks/`: SAM 2.1 on ONNX Runtime (encode once, decode per click), the segmenter with its model choice and kept encodings, mask shaping, the cut shared by develop, video and geometry exports, and tracking through video on its own worker. Masks are kept in the project beside results.
- New commands: `mask.make`, `mask.redo`, `mask.shape`, `mask.remove`, `mask.list`, `mask.track`, `mask.stop`, `mask.status`, all `unlocked` (run without the notes lock); `depth.develop`, `video.export` and `geometry.export` take `mask`, `mask_mode` and `fit`; `bridge.send_formvfx` takes `what: mask`. Routes to prepare a picture, preview a mask and read a mask's files and frames. The registry takes array parameters.
- Every model has a `task` (`depth` or `mask`) and video-only depth models are marked; `service.check` refuses the wrong task.
- SAM 2 at 2b90b9f and Video Depth Anything at 4f5ae23 are vendored unchanged; Video Depth Anything's `easydict` import is met by FormDepth's own stand-in. Hydra 1.3.2 and iopath 0.1.10 join the torch runtime, and omegaconf moves to 2.3.0.
- The window: the viewer draws overlays, marks and a cut and hands clicks to a tool; `mask-state.ts`, `masks-panel.ts`, `video-masks.ts`, a Mask track in `video-timeline.ts`, a mask layer and tool in `video-state.ts`, and masked reliefs in `relief-scene.ts`.
- The MCP server's instructions and tool notes describe the project and say only note changes are undo steps.
- The driving pack gains `masks`; `add-model` covers tasks, export licences and shims.

## 0.4.0

FormDepth becomes a studio: four modules for depth, a library, video and 3D, with far more control over the map, and a link with FormVFX that works both ways.

For the person using it:

- Modules: Depth, Library, Video and 3D, switched from the pill in the top bar or with Ctrl+1 to Ctrl+4 (Cmd on a Mac). Side columns are sections you fold, Alt-click to keep one open, and drag into the order you like; sliders take a drag (Shift for fine), the arrow keys or a typed number, and a double-click resets them.
- Depth: a navigator, twelve presets (relief, stencil layers, fog, near subject, background, high contrast and five colour looks) and the depth maps on the left; the view modes, 1:1 and Fit under the stage; Adjust (edge-keeping smoothing, near and far points, gamma, contrast, brightness, levels, invert) on the right, which the stage, histogram, Video and 3D follow at once.
- Colour maps open on the nineteen Upgraded-Depth-Anything-V2 favourites, with the full 170 and Grey a click away.
- Develop and send writes the adjusted map again from the model's own values, in the formats you tick, and on request through the nineteen Default maps or every map once.
- Library: a grid of your pictures and videos with a filter, a sort and a size slider; double-click opens one.
- Video: drop or choose MP4, MOV, M4V, WebM, MKV or AVI. The Video module plays the clip beside its depth with a transport, a typed timecode, in and out points and a timeline with picture and depth tracks. Run depth over the range, steadied from frame to frame so it does not flicker, and export a depth MP4 (grey or through a colour map), 16-bit or 8-bit PNG sequences or EXR frames. Video needs FFmpeg, which you install yourself; FormDepth says how when it is missing.
- 3D: the shown map, or the video's current frame, raised into a mesh, a wireframe or a point cloud you can turn about, coloured from the picture, the colour map or grey, flat or lit. Export GLB, PLY or OBJ, in metres from the metric models.
- FormVFX: send a depth map, its colour version, the picture, a video or a whole depth sequence into FormVFX's open composition (FormVFX asks you first), and bring FormVFX's finished renders back into the project from the Video module to give them depth.
- Home describes what this version does and counts pictures and videos apart.

For developers:

- `backend/app/depth/adjust.py` (the tone settings and edge-keeping smoothing), `develop.py` (re-writing a result from its `raw.npy`, kept with every new result), colour map groups in `colour.py`, and a smoothed preview route (`preview?smooth=N`).
- `backend/app/video/`: finding FFmpeg and FFprobe (`ffmpeg.py`), reading frames once on adding (`frames.py`), depth over a frame range with scale matching and temporal steadying under one global range (`depth.py`), and exporting MP4, PNG and EXR (`export.py`). Frame routes for the source and the depth sequence.
- `backend/app/geometry/`: relief meshes and point clouds with optional metric placement, and FormDepth's own PLY, OBJ and GLB writers.
- `backend/app/bridges/formvfx.py`: discovery, sends over FormVFX's JSON-RPC route with `bridge` events, and the list of FormVFX's finished renders. `backend/app/core/discovery.py` publishes `engine.json` while the engine runs.
- New commands: `depth.develop`, `video.ffmpeg`, `video.probe`, `video.export`, `geometry.export`, `bridge.formvfx_status`, `bridge.send_formvfx`, `bridge.formvfx_renders`; `depth.run` gains `temporal`, `first` and `last`; `project.add` takes videos. New refusal codes `ffmpeg_missing` and `formvfx_not_running`. The adjustment parameters are shared from `app/cmd/adjust_params.py`.
- The window: `ui/modules.ts` registers modules; `ui/panel.ts` and `ui/slider.ts` are adapted from FormLit; `ui/tone.ts` mirrors the engine's tone; `ui/left-column.ts`, `adjust-panel.ts`, `develop-panel.ts`, `library.ts`, `video-*.ts`, `frame-cache.ts`, `timecode.ts` (from FormVFX), `depth3d.ts`, `depth3d-panels.ts` and `relief-scene.ts`, with `styles/studio.css`, `library.css`, `video.css` and `depth3d.css`. The side panel is gone; the filmstrip runs along the bottom.
- three.js 0.187.0 (MIT), the version FormTools uses, loads as its own chunk the first time 3D is shown.
- The driving pack gains `video-3d-and-formvfx`.

## 0.3.0

FormDepth makes depth maps from your pictures, with models you choose to download.

For the person using it:

- Models: Home's Models page lists ten models from their publishers on Hugging Face. Depth Anything V2 Small and Depth Anything 3 Small, Base, Large 1.1, Mono Large and Metric Large are free to use. V2 Base and Large and Depth Anything 3 Giant 1.1 and Nested Giant Large 1.1 are for non-commercial use: each downloads only after you tick its licence box, and only you can tick it.
- Downloads show their progress, continue where they stopped after Cancel or a restart, and keep nothing that fails its SHA-256 check. Remove frees the space.
- Pictures: drop PNG, JPEG, WebP, BMP or TIFF pictures anywhere on the window, or use Choose files (Ctrl+O, Cmd+O) or Open a folder. FormDepth keeps its own copy of each, so moving the original later loses nothing.
- The workspace: a strip of pictures, a stage you can zoom and drag, and a column with Depth, Picture, Wipe and Side by side, 170 colour maps that recolour at once, a histogram, Export and every map made for the picture.
- Depth maps: Make depth (Ctrl+Enter) or All pictures, with the input size you choose. Each map is a 16-bit PNG from 0 to 65535 and a float TIFF from 0 to 1, near white, and on request an 8-bit PNG, a colour PNG or an EXR of the model's own values, in metres for the metric models. Paths in any language work.
- A picture with nothing to measure is refused with a sentence instead of giving a black file, and the rest of a batch goes on.
- Home shows this computer's project and the formats FormDepth reads. The template's notes view is gone from the window.

For developers:

- `backend/app/models/`: the catalogue pinned by revision, size and SHA-256 per file; the store; resumable, hash-checked downloads; the licence record. `model.accept_licence` and `model.withdraw_licence` are window-only.
- `backend/app/depth/`: ONNX Runtime for V2 Small, PyTorch for V2 Base and Large and the DA3 family, the NaN and flat-map guards, the PNG, TIFF, EXR and colour writers (EXR written by FormDepth itself), the colour maps and a one-at-a-time job queue. `backend/app/project/` keeps the project.
- New commands: `model.list`, `model.get`, `model.download`, `model.cancel`, `model.remove`, `project.list`, `project.add`, `project.remove`, `project.clear`, `depth.run`, `depth.stop`, `depth.status`, `depth.runtime`, `depth.colour_maps`, `export.result`. Refusals start with `licence_not_accepted`, `model_not_installed`, `runtime_missing` or `flat_map`.
- `./formdepth install-ml [--torch] [--index-url URL]` installs the optional model runtime from `backend/requirements-ml.txt` and `backend/requirements-torch.txt`; the engine still starts on `requirements.txt` alone.
- `./formdepth cli depth run PICTURE...` makes depth maps without the engine; a headless `model.download` now waits for its files.
- Depth Anything 3 0.1.1's and Depth Anything V2's network code is vendored unchanged in `backend/vendor/` with its Apache-2.0 licence; the `depth_anything_3` package and its GPL dependency `evo` are not installed. The freeze packs the folder.
- The window: `io/depth-api.ts`, `ui/model-store.ts`, `ui/project-store.ts`, `ui/models-page.ts`, `ui/workspace.ts`, `ui/viewer.ts`, `ui/results-side.ts`, `ui/run-bar.ts`, `ui/drop.ts`, with `styles/models.css`, `styles/workspace.css` and `styles/side.css`.
- The driving pack gains `depth-and-models`, the harness pack `add-model`.

## 0.2.0

FormDepth gets the Form look. The work it does is still the template's list of notes; depth arrives in 0.3.0.

For the person using it:

- Home: FormDepth opens on a Home page with a side panel you can resize or hide, a drop zone for pictures, folders and video, recent projects, a Models page and what each coming version brings.
- Preferences: a panel with its section names in a rail beside it, joined by a wire that follows the section you are in. Sections fold, and the rail folds down to its icons.
- Sixteen themes, AMOLED Black among them, nine accent colours or any colour you pick, and Compact, Standard or Comfortable density. Your theme is there from the first frame, with no flash of another one.
- You can choose whether FormDepth opens on Home, and reset every preference with two clicks.
- The menu stays under the top bar, is at most three quarters of the window tall, and shows a small pill at its bottom while more rows are below. Before, it began just inside the bar and could reach the bottom of the window.
- The tab, the desktop splash and Home show FormDepth's mark, and the splash's bar is the family orange.
- Keys: Ctrl+Comma (Cmd+Comma on a Mac) opens Preferences; the arrow keys, Home and End move through the Preferences rail and the menu.

For developers:

- `ui/theme-profiles.ts` holds the profiles and `ui/themes.ts` adds `setProfile`, `setAccent`, `setDensity` and `onAppearance`; `index.html` repeats the profiles so they apply before the first paint.
- `ui/home.ts` and `ui/preferences.ts` are new modules, with `styles/home.css` and `styles/prefs.css`; the top bar gains Home and Preferences buttons.
- `docs/MANUAL.md` describes the window for people; the harness pack's add-pane guide covers Home, Preferences, appearance and menus.

## 0.1.0

The first version.

For the person using it:

- A desktop window that keeps a list of notes: add a note, remove one, clear the list. The engine on your computer holds the notes; the window shows them.
- An agent dock in the window, and an MCP server, so an agent program can read and change the same list.
- Nothing is sent over the network.

For developers:

- `./formdepth` boots the engine on 127.0.0.1:8294 and the window on http://localhost:5294; `install`, `install-desktop`, `desktop dev`, `desktop build`, `doctor`, `mcp`, `cli`, `agents`, `build`, `serve`, `freeze`, `clean` and `version` work on macOS, Linux and Windows (`formdepth.bat`).
- One command catalogue in the engine feeds the MCP tools, the command line and the driving skill pack's reference; `./formdepth agents sync` writes `agents/manifest.json` and the mirrors, and `agents check` fails on drift.
- `ci.yml` type-checks and builds the window, compiles, self-checks and probes the engine, checks the scripts and runs `agents check`.
- `apps/formdepth.json` and `apps/products-row.json` propose the registry entry and the portal row.
