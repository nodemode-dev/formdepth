# User Manual

This is the FormDepth user manual: what the app does and how to use it, written for the person making depth maps rather than for a developer. FormDepth turns pictures and video into depth maps, masks and 3D on your own computer, and sends the results to Blender, FormSculpt, FormVis and FormVFX. It runs as a desktop app on macOS, Windows and Linux, in a browser from a checkout, and (in testing) on Android.

The manual inside the app is `docs/MANUAL.md`: Home, Manual, or F1 from anywhere, with a contents column and a search field. These wiki pages follow it area by area and are checked against the menus and commands in the code of v0.10.0. Where the in-app manual is older than the code (it still describes the window as of v0.7.0 in its first lines), these pages say what the code does now.

## The window

| Part | Where | What it is for |
| --- | --- | --- |
| Top bar | the top edge | the menu bar, the app's name, Home, Undo, Redo, Search Commands, the light and dark switch, Preferences and the agent dock button. On Linux and Windows it is the window's titlebar too, with minimise, maximise and close at the right |
| Home | over the side panel and main area | starting a project, recent projects, the models, the manual |
| Workspace | the side panel and main area | four modules: Depth, Library, Video and 3D, switched from the pill in the top bar or with Ctrl+1 to Ctrl+4 (Cmd on a Mac) |
| Agent dock | the bottom or the right | a terminal, the agent programs and the Assistant |
| Status bar | the bottom edge | whether the engine is connected, the last message, the version |

## The menus

The menu bar is built from one list in the code (`frontend/src/ui/menubar.ts`), so the in-window bar on Linux, Windows, Android and a browser, and the macOS menu bar at the top of the screen, hold the same rows.

| Menu | What is in it | Page |
| --- | --- | --- |
| FormDepth (macOS only) | About FormDepth, Preferences, Providers..., Services, Hide, Hide Others, Show All, Quit | [[Manual-Settings-and-Keys]] |
| File | Add Pictures or Videos (Ctrl+O), Add a Folder of Pictures; on Linux and Windows also Preferences and Providers... | [[Manual-Files-and-Export]] |
| Edit | Undo, Redo, Search Commands (Ctrl+K); on a Mac also Cut, Copy, Paste and Select All | [[Manual-Settings-and-Keys]] |
| View | Home, Workspace, Depth, Library, Video, 3D, Zoom In, Zoom Out, Actual Size, Switch Light and Dark, Use the Desktop's Titlebar (Linux), Full Screen (Mac) | [[Manual-Settings-and-Keys]] |
| Depth | Make Depth Map (Ctrl+Enter), Mask Tool, Models | [[Manual-Depth-and-Masks]] |
| Video | Play or Pause Video, Set In Point, Set Out Point | [[Manual-Library-and-Video]] |
| Commands (not on macOS) | every command in the engine's catalogue, by title; one that needs values ends in "..." and asks for them | [[Manual-Assistant-and-Agents]] |
| Window | Agent Dock (Ctrl+J), Assistant, New Terminal Tab, Install Claude Code, Codex, OpenCode, Grok Build, Cursor, Antigravity and Ollama; on a Mac also Minimize, Zoom and Close | [[Manual-Assistant-and-Agents]] |
| Help | Manual (F1), About FormDepth (not on macOS, where it is in the FormDepth menu) | this page |

**Search Commands** (Ctrl+K, Cmd+K on a Mac) finds any of these by a few letters of its name.

## Pages of this manual

- [[Manual-Home-and-Models]]: Home, the Models page, ONNX Runtime, PyTorch and FFmpeg
- [[Manual-Depth-and-Masks]]: making a depth map, presets, Adjust, masks, developing, colour maps and the histogram
- [[Manual-Library-and-Video]]: the Library grid, the Video module, its transport and timeline, video depth and video masks
- [[Manual-3D-and-Sending]]: the 3D view, Geometry and links, Blender, FormSculpt, FormVis and FormVFX
- [[Manual-Files-and-Export]]: what opens, what is written, where it goes
- [[Manual-Assistant-and-Agents]]: the agent dock, the Assistant, outside agents and the questions they raise
- [[Manual-Settings-and-Keys]]: Preferences, themes, interface size, every shortcut
- [[Manual-Android-and-Touch]]: FormDepth on Android

## Common tasks

**Make your first depth map**
1. Home, Models: press Download on Depth Anything V2 Small (99 MB; it runs on ONNX Runtime, which every installer carries).
2. Home, Start, Choose files (Ctrl+O), or drop a picture on the window.
3. In Depth, check the model in the run bar and press Make depth (Ctrl+Enter).
4. The map appears on the stage beside the picture; its files are already written beside the picture in the project.

**Get a 16-bit depth map for another app**
1. Make the map as above, with 16-bit PNG ticked in the run bar's Files.
2. In Export, type a folder (`~` is your home folder) and press Export, or use Develop and send to write it again through your Adjust settings.

**Cut out the subject and keep only its depth**
1. Download SAM 2.1 Tiny or Base Plus on the Models page.
2. In Depth, Masks, choose Click and click the subject; Shift-click what to leave out.
3. Keep as mask, then set Show depth to Subject. Develop and 3D now write only that part.

**Turn a picture into a mesh for Blender**
1. Make a depth map (MoGe-2 gives metric depth and its own camera, with PyTorch installed).
2. In 3D, choose Mesh, set Depth and Edge cut, then Export as GLB with Picture as a texture.
3. Or in Depth, Geometry and links, Blender, Send as a Mesh, and import it in Blender's FormDepth tab.

**Make depth for a video**
1. Install PyTorch (Models, Model runtime) and FFmpeg (the FFmpeg card gives the install line).
2. Download Video Depth Anything Small, add the video, set the range with I and O in Video.
3. Run the range, then Export as an MP4, a PNG sequence or EXR frames.

**Undo**
Ctrl+Z undoes, Ctrl+Shift+Z (Shift+Cmd+Z) redoes, also from the top bar.

## When something goes wrong

- The status bar says the engine is not connected: in the desktop app, quit and start it again; from a checkout, run `./formdepth` again, or `./formdepth doctor`.
- A model will not run: its card names what it needs. "(needs PyTorch)" opens the Models page; a your-choice model needs its licence ticked first.
- A run is refused with `input_too_large`: the picture at that input size would not fit in memory. Take the input size the message names, or close other programs.
- Video does nothing: FFmpeg is missing. The FFmpeg card on the Models page gives the install line; press Look again.

More, for developers, on [[Troubleshooting]].
