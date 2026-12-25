# FormDepth manual

How to use FormDepth's window, part by part. This page follows the version on `main`; at 0.7.0 FormDepth makes, develops and exports depth for pictures and video, cuts out masks with SAM 2.1 and follows them through video, raises depth into 3D with MoGe-2's camera and normals, hands it to Blender, FormSculpt, FormVis and FormVFX, and lets Claude Code, Codex, Cursor and Antigravity do all of it, asking you first. The same page is Home's Manual.

## The window

| Part | Where | What it is for |
| --- | --- | --- |
| Top bar | the top edge | the menu bar (File, Edit, View, Depth, Video, Commands, Window, Help), the app's name, Home, Undo, Redo, Search Commands, the light and dark switch, Preferences and the agent dock. On Linux and Windows it is the window's titlebar too, with minimise, maximise and close at the right; drag it to move the window and double-click it to maximise. On a Mac the menus are in the menu bar at the top of the screen instead |
| Home | over the side panel and the main area | starting a project, recent projects and the models |
| Workspace | the side panel and the main area | the work itself, in four modules: Depth, Library, Video and 3D, switched from the pill in the top bar or with Ctrl+1 to Ctrl+4 (Cmd on a Mac) |
| Agent dock | at the bottom or the right | a terminal and the agent programs, each connected to FormDepth |
| Status bar | the bottom edge | whether the engine is connected, the last message, the version |

## Home

FormDepth opens on Home. Its side panel has four pages and two ways out:

- **Start**: Choose files and Open a folder, this computer's project with its picture and map counts, and what FormDepth makes, with the version that brings each.
- **Recent projects**: the one project this version keeps on this computer.
- **Models**: every model FormDepth can download, in two groups, with Download, Cancel and Remove.
- **Manual**: this manual inside the window, with What changed (every version's notes) and Releasing beside it. The contents column on the left jumps to a section, and its search field keeps only the sections whose titles hold a word (Enter goes to the first). F1, or Manual in Search Commands, opens it from anywhere.
- **Workspace** leaves Home; so do Home in the top bar and Open the workspace.
- **Claude Code, Codex, OpenCode, Grok Build, Ollama** opens the agent dock.

Drag the side panel's edge to make it wider or narrower (double-click it for the first width, or focus it and use the arrow keys), or use the tab on its edge to hide it; FormDepth remembers both. In a window narrower than 720 pixels the pages are a row at the top instead.

## Models

No model comes with FormDepth. Each card names the model, its family, a badge for its group, its licence (a link to the licence's text), its size and its Hugging Face repository at the revision FormDepth downloads (a link to the model card).

- **Free to use** models allow any use, commercial work included: Depth Anything V2 Small, Depth Anything 3 Small, Base, Large 1.1, Mono Large and Metric Large, Video Depth Anything Small (videos only), and SAM 2.1 Tiny and Base Plus for masks, each also as a video model for following a mask through a clip. Cards say masks or video where a model is for those.
- **Your choice** models are for non-commercial use only (CC BY-NC 4.0): Depth Anything V2 Base and Large, Depth Anything 3 Giant 1.1 and Nested Giant Large 1.1. Read the licence, then tick the box on the card to accept it; Download stays off until you do. Untick it to withdraw. Only you can tick it: an agent cannot.

Download shows a bar and how much has arrived. Cancel keeps what arrived, and the next Download continues from there. Every file is checked against its SHA-256 before it counts; a file that does not match is deleted and the card says so. Remove deletes the model's files from this computer.

The page starts with **Model runtime**, three cards for what runs the models and reads video:

- **ONNX Runtime** comes with FormDepth and runs Depth Anything V2 Small and SAM 2.1's picture masks, so a first depth map needs only V2 Small's download (99 MB).
- **PyTorch** runs every other model: V2 Base and Large, Depth Anything 3, Video Depth Anything, MoGe-2 and following a mask through video. It is about 1 GB on CPU and more with CUDA, so it is a separate install: pick Standard build or CPU only (smaller; the right one on a computer without an NVIDIA card) and press Install. The card shows pip's progress on one line, and Cancel keeps what arrived. In an installed FormDepth it goes in a runtime folder in FormDepth's data, made with a Python of the engine's own version, which the card names; install that Python from python.org first if you do not have it. FormDepth uses PyTorch as soon as it is in, with no restart. In a checkout it goes in `backend/venv`, as `./formdepth install-ml --torch` does.
- **FFmpeg** reads and writes video. It is a separate program FormDepth never bundles: the card gives the line that installs it on this computer (Homebrew on a Mac, winget on Windows, your package manager on Linux). Press Look again once it is in; no restart is needed.

A model whose runtime is missing still downloads; its card says it needs PyTorch, and the run bar and Video's run panel mark it "(needs PyTorch)" and open this page when you try to run it. The run bar offers only models that are installed and accepted when they need to be.

## Workspace

Drop pictures (PNG, JPEG, WebP, BMP, TIFF) or videos (MP4, MOV, M4V, WebM, MKV, AVI) anywhere on the window, or use Choose files (Ctrl+O, Cmd+O on a Mac) or Open a folder. FormDepth copies each into its project, so moving the original later does not lose its maps. A picture can be up to 200 MB and a video up to 8 GB. A video's frames are read once as it is added, which takes a few seconds per minute; video needs FFmpeg on your computer (the FFmpeg card on the Models page says whether it is found and how to install it). If the project's own list (`project.json`) is damaged, FormDepth says so and keeps the old file beside it as `project.json.unreadable`; your pictures and maps stay in the project folder. If the file cannot be read just then, because another program holds it, FormDepth leaves it alone, saves nothing over it and keeps trying.

Every module's side columns are made of sections. Click a section's heading to fold it, Alt-click to keep only that one open, and drag a heading to put the sections in another order; FormDepth remembers both. A slider takes a drag (hold Shift for fine steps), the arrow keys, or a typed number in its box; double-click its track to put it back.

## Depth

The module for one picture at a time.

| Part | What it does |
| --- | --- |
| Run bar | the model, the input size (empty means the model's own: 518 for V2, 504 for Depth Anything 3; larger is finer and slower, 140 to 2016), the files to write, Make depth (Ctrl+Enter), All pictures and Stop, with the job's progress |
| Strip | the project's pictures and videos along the bottom with how many maps each has; click or use the arrow keys to choose one, the bin removes it from the project. Choosing a video opens Video |
| Navigator | the whole picture small, the part on the stage outlined; click to move there |
| Presets | twelve starting points: Plain, Clean relief, Stencil layers, Fog pass, Near subject, Background only, High contrast, and the Spectral, Turbo, Thermal, Terrain and Contours looks. Each sets the Adjust sliders and the colour map, which you can take further |
| Depth maps | every map made for the chosen picture: its model, input size, time, unit and number of files; click one to show it. "Focal length guessed" beside the metres of Depth Anything 3 Metric Large means the file did not say its focal length, which screenshots, many edited copies and all videos do not, so a 26 mm lens was assumed: the shape holds, but every distance can be too long or too short by the same factor |
| Stage | the chosen picture and its depth map; scroll to zoom about the pointer, drag to move, double-click to fit. Under it: Depth, Picture, Wipe (drag the divider), Side or Normals (the map's normal map, once made in Geometry and links), the zoom, 1:1 and Fit |
| Adjust | Smoothing (keeps edges), Near and Far (what becomes black and white), Gamma, Contrast, Brightness, Levels (steps, for stencils) and Invert. The stage, the histogram, the Video module and the 3D module all follow these at once; the reset tool puts them back |
| Masks | Off, Click or Box. Click what to keep, Shift-click (or Alt-click) what to leave out, or drag a box in Box; the mask shows at once over the picture with its score. Escape or Clear forgets the clicks. Keep as mask saves it, Replace makes the selected mask again. Each mask has a name you can type over, its share of the picture and a bin; Grow, Feather and Invert change the selected one. Show depth: Whole, Subject or Background; with Subject or Background, Develop and 3D write only that part, and Fit stretches the depth range over it |
| Develop and send | writes the map again from the model's raw values with the Adjust settings, in the formats ticked, and on request through the nineteen Default colour maps or through every map once. The FormVFX row sends the depth, its colour version or the picture to FormVFX |
| Colour map | the Default nineteen (the Upgraded-Depth-Anything-V2 favourites) or the Full list of 170, each also reversed, with a filter, and Grey; the choice recolours the map at once |
| Histogram | how the depth values spread after Adjust, far on the left and near on the right, in the chosen colours |
| Export | copies the shown map's files to the folder typed above it (`~` is your home folder) |

Under 1180 pixels wide the left column folds away, and under 860 the right one.

Developed files go in the map's `developed` folder, beside the run's own files; `developed/maps/` holds the colour-map set.

## Library

A grid of the project's pictures and videos. All, Pictures and Videos narrow it; type in the filter to match names; sort by the order added, name, size or number of depth maps; the Size slider sets the cards' width. Click a card to choose it, double-click or press Enter to open it in Depth (a picture) or Video (a video). The bin on a card removes it from the project. Here and in the filmstrip, FormDepth asks first when it has depth maps or masks, because they are deleted with it and cannot be brought back.

## Video

| Part | What it does |
| --- | --- |
| Stage | the frame under the playhead as Picture, Depth, Wipe (drag on the stage) or Side, coloured with the Depth module's Adjust settings and colour map. A note says when the frame has no depth yet |
| Transport | first and last frame of the range, previous and next frame, Play, Loop, the timecode (type a time, a frame number or seconds such as `2.5s` and press Enter) and the frame count; the menu on the right picks which depth run to show |
| Timeline | the ruler with timecode, the range as an orange bar with ends you can drag, green marks for frames already loaded, and the Picture, Depth and Mask tracks (the Mask track marks the selected mask's frame and the frames it was followed through); click or drag to move the playhead, wheel to scroll, Ctrl or Cmd and wheel to zoom, the button at its left or Backslash to see the whole clip |
| Clip | the name, size, rate, length, codec and the range |
| Depth run | the model (Video Depth Anything Small, marked steady, reads 32 frames at a time and steadies them itself), the input size and Steadying (how much each frame leans on the one before, 0 to 0.95, 0.3 at first), and Run the range, with a meter; the timeline fills in as frames finish. A new run with the same model and size replaces the last one for this video |
| Export | the run as an MP4 (grey or through the colour map), a 16-bit or 8-bit PNG sequence or EXR frames, with the Adjust settings if you tick it, to the folder typed (`~/Movies/FormDepth` at first) |
| Masks | Click or Box on a paused frame, Keep on this frame, then Follow In to Out to carry the selected mask through the range; the meter and the timeline's Mask track show it working, and the status says whether it uses SAM 2.1's memory (with the torch runtime and a SAM 2.1 video model) or masks each frame again. Write through the mask: Whole, Subject or Background for Export; the mask must have been followed over the whole run |
| FormVFX | Send depth (the run as a 16-bit sequence), Send the clip, Send mask (a followed mask as a matte sequence), and the movies and stills FormVFX has rendered, each with Add to bring it into the project |

Keys while Video is shown: Space plays or pauses, Left and Right step a frame (with Shift, ten), Home and End go to the range's ends, I and O set the range's start and end at the playhead.

## 3D

Raises the map shown in Depth, or the Video playhead's frame when it has depth, into a relief. Drag to turn it, right-drag or Shift-drag to move it, scroll to come closer. Under the stage: Front, Angle, Top and Side, Spin, Grid, and the counts.

| Section | What it does |
| --- | --- |
| Shape | Mesh, Wire or Points; Step (every n-th pixel), Depth (how far the nearest point stands out, in picture heights), Edge cut (leaves out triangles that would stretch from a near subject to the background; 0 keeps all) and Point size |
| Look | colour from the Picture, the Colour map or Grey, and Flat or Lit shading |
| Export | GLB, PLY or OBJ, a mesh or points as shown, to the folder typed (`~/Documents/FormDepth` at first). Place in metres is for maps from a metric model. Picture as a texture puts the picture on a GLB mesh; Camera in the file adds the picture's camera (a glTF camera, or the intrinsics as comments in PLY and OBJ); Normals takes the model's own (MoGe-2), works them out from the depth, or leaves them out; Triangles brings a mesh down to at most that many. Files are made from picture maps; for a video frame, export the frame from Video and add it as a picture |

The stage builds from the 8-bit map for speed; the file is written from the full values. With Subject or Background chosen in a Masks section, both the stage and the file keep only that part.

## Geometry and links

The section under Develop and send in the Depth module.

| Part | What it does |
| --- | --- |
| Camera | the shown map's camera: its view across in degrees, its focal length on 36 mm film, and where it came from: estimated by MoGe-2, the picture's own focal length, or a 26 mm guess |
| Normal map | Make writes a normal map beside the developed files, OpenGL (Blender, glTF) or DirectX colours, from the model's own normals (MoGe-2) or worked out from the depth. The stage's Normals view shows it |
| Blender | Send as a Plane (the picture's shape, raised by its depth in Blender), a Mesh (textured, with normals) or Points. Add-on saves the FormDepth Link add-on: in Blender, Edit, Preferences, Extensions, Install from Disk. In Blender's sidebar (N), the FormDepth tab has Import Latest, Import Project Item (pick any picture and depth map from Blender) and Live (brings each send in as it arrives). Each comes with a camera matched to the picture, and the render size is set to the picture's |
| FormSculpt | Send with GoF writes the mesh into FormSculpt's GoF folder for Blender, Unreal, FormSurface or any app (OBJ), and lists it there; FormSculpt's own receivers take it from there. The line says where the folder is, and whether FormSculpt runs |
| FormVis | Send as a layer gives FormVis the depth map, the colour depth, the normal map, the selected mask's matte or the picture. When FormVis runs and allows outside agents (its Preferences, Plugins), it asks you and adds it to its open document; otherwise the file waits in FormDepth's hand-off folder for you to open |

MoGe-2 (Small, Base, Large) makes depth in metres with its own camera and normals, so its meshes stand in metres in front of a camera that sees them as the picture. It needs the torch runtime (`./formdepth install-ml --torch`).

## FormVFX

FormDepth finds a FormVFX running on this computer by itself, and FormVFX finds FormDepth the same way. Anything you send arrives in FormVFX's open composition after you allow it there; the status line says when it is sent. Renders FormVFX finishes are listed in the Video module's FormVFX section for as long as FormVFX runs.

The files, written beside each picture in the project and named after it:

| File | Holds |
| --- | --- |
| `_depth16.png` | 16-bit greyscale, near white, from 0 to 65535 |
| `_depth32.tiff` | 32-bit float, near white, from 0 to 1 |
| `_depth8.png` | 8-bit greyscale, near white |
| `_depth_raw.exr` | the model's own numbers: metres for Metric Large and Nested, relative values otherwise |
| `_depth_<map>.png` | the map through the chosen colour map |
| `_alpha.png` | written beside files developed through a mask: the mask as a grey matte. Masked PNG and TIFF files are 0 outside it, EXR files hold no number (NaN) there, and colour files carry it as their transparency |

A video's EXR frames, from Video's Export, are not the model's own numbers: they are float values rebuilt from the run's 16-bit sequence, after Steadying, and cut to the one range of the whole run (metres for metric models, relative values otherwise).

A picture with no depth to measure (one flat colour) is refused with `flat_map` and the rest of a batch goes on.

Before a run starts, FormDepth works out how much memory it needs and compares it with what the computer can spare: at most 60% of its memory, and no more than 85% of what is free at that moment. On a Mac the graphics chip shares that memory, and a larger input size costs the square of the extra: Depth Anything V2 Large needs about 2.4 GB at its own size on a 1920 by 1080 picture, and about 12 GB at 1022. A run that would not fit is refused with `input_too_large`, naming the largest input size that fits; a Video Depth Anything range that would not fit, with `range_too_long`, naming the longest range. Close other programs or take the size it names. On a computer with an NVIDIA card the network's memory is the card's own, so the check does not apply there; on a Mac, PyTorch is also kept to its recommended share of memory, so anything the check misses stops with an out-of-memory error instead of slowing the whole computer. `FORMDEPTH_MEMORY_GUARD=off` turns the check off.

From a terminal, `./formdepth cli depth run PICTURE... --model da3-small` writes the same files beside the pictures, or into `--out DIR`.

## Agents

Claude Code, Codex, OpenCode, Grok Build, Cursor and Antigravity can do everything the window does, through FormDepth's MCP server, and you stay in charge in the window. Ollama runs a model on your own computer in a dock tab.

| Where the agent runs | How it starts | Connected by |
| --- | --- | --- |
| A tab of the agent dock (Ctrl+J) | the dock's program buttons | the window itself, with a key for that tab |
| A terminal in the checkout | `./formdepth claude`, `codex`, `cursor`, `antigravity` or `grok` | `./formdepth mcp`, named in `.mcp.json` (Claude Code and Grok Build), `.codex/config.toml`, `.cursor/mcp.json` and `.agents/mcp_config.json` |
| Anywhere on this computer | the program as usual | `./formdepth agents install` registers FormDepth's server and its skill packs for that program (Claude Code, Codex, Cursor, Antigravity and OpenCode) |

### The Assistant

Preferences, Providers chooses a language model for the Assistant: OpenCode, OpenCode Go, Anthropic, OpenAI, xAI, Google, OpenRouter, Ollama, LM Studio, or a provider of your own (Add Your Own Provider: a name, an OpenAI-compatible address, a model and a key). Load Models fills the model list from the provider. Save Key keeps the key in the system keychain, or encrypted in a file only you can read where there is none; it is never shown again, only its last four characters. Turn on the Assistant there and the agent dock gains an Assistant tab (also Window, Assistant): ask it in plain words, and the model works through FormDepth's own commands, as a dock tab does. It is off until you turn it on, and it talks only to the provider you chose.

What an agent may do without you:

| It wants to | You see |
| --- | --- |
| read the project, look at a picture, map or mask, read the manual | nothing; reading never asks |
| make depth, a mask, an export or a mesh, add or remove items | a box in the middle of the window with every argument of the call: Deny, Allow once or Always allow (that tool only, for every outside agent, until you choose Ask me each time) |
| run a command by name (`formdepth_execute`) | the same box, with Deny and Allow once only |
| download a model, or send to Blender, FormSculpt, FormVis or FormVFX | the same box every time, with Deny and Allow once only, even after Always allow |

A question waits 90 seconds, and at most four wait at once. A dock tab acts without the box for ordinary changes, since you started it beside the window, but downloads and sends still ask. Outside agents in the menu changes the standing choice (ask, allowed, blocked); blocked refuses every change at once. When the window is closed, an outside agent can read but nothing it asks to change goes through. Only this window answers: agents get their own key, which reaches the MCP server and nothing else.

An outside agent reads pictures and videos, and writes exports, only in the agent folder (`agent-output` in FormDepth's data folder, private to you; `formdepth_folders` names it), and each export goes into a new or empty folder there, so nothing is written over. To work on a picture of yours, add it from the window. The Blender add-on and the command line count as outside agents while FormDepth runs, so their changes ask too.

The tools are named `formdepth_` and the operation (`formdepth_depth_run`, `formdepth_mask_make`, `formdepth_bridge_send_blender`), with `formdepth_status` first and `formdepth_view` to see a picture, depth map, normal map, mask or mask overlay. The server also offers this manual, the changelog and the skill packs as resources, and three ready-made jobs as prompts (Picture to Blender, Mask the subject, Check a depth map; in Claude Code, `/mcp__formdepth__picture_to_blender` and the like). `./formdepth cli view` writes the same images from a script.

## Android

FormDepth for Android (Android 14 or newer) is the same window, with the engine inside the app. On a wide screen with a mouse it is the desktop layout; on tablets and phones the menus and buttons are larger, and every menu stays in the menu row, which you can swipe sideways. Share pictures to FormDepth from another app, or use Add Pictures, to add them to the project.

Depth maps and masks work on Android with the ONNX models: download Depth Anything V2 Small and SAM 2.1 Tiny or Base Plus on the Models page, then make depth and masks as on a computer. The model runs in the window, on the device's graphics where its WebView offers WebGPU, else on its processor, so keep FormDepth open while it works; a first run loads the model, which takes a little longer. Developing, normal maps, meshes and point clouds and the 3D view (where the device offers WebGL2) work too.

Not available on Android, and FormDepth says so when you try: the models that need PyTorch (Depth Anything 3, V2 Base and Large, MoGe-2, Video Depth Anything), video of any kind (Android runs no FFmpeg for an app), and sending to other apps. Use FormDepth on a computer for them.

The agent dock there has the Assistant, Ollama (type its address: another computer, or Termux on the device) and a Termux tab: Claude Code, Codex, OpenCode and Grok Build run inside [Termux](https://termux.dev) once you allow FormDepth to run commands in Termux and add `allow-external-apps=true` to `~/.termux/termux.properties`; the tab lists only the ones Termux has, and otherwise shows those two steps.

## Preferences

Open it with the gear in the top bar, Preferences at the foot of Home's side panel, or Ctrl+Comma (Cmd+Comma on a Mac).

The section names float in a rail to the left, joined to the panel by a wire that follows the section you are in. Click a name, or use the arrow keys, Home and End in the rail, to go to a section; click a section's heading to fold it; the button under the names folds the rail down to its icons.

| Section | Setting | What it does |
| --- | --- | --- |
| General | Open on Home when FormDepth starts | on by default; off opens the workspace at the next start |
| General | Use the desktop's titlebar (Linux) | on, your desktop draws the window's titlebar and FormDepth's menus sit in a row under it; off, FormDepth draws its own titlebar with the menus inside; kept for the next start |
| General | Reset All Preferences | click twice to put every preference of this window back; your projects are kept |
| Appearance | Theme | twenty-six themes, FORM-DARK first: FORM-DARK, Studio Dark, NodeMode Dark, Light, GitHub Dark, Midnight Blue, Forest, Ember, Violet Haze, Slate, Mono Ink, Sand, Deep Ocean, Rose Noir, Terminal Green, High Contrast, AMOLED Black, Paper, Mist, Sage, Blossom, Graphite, Dusk, Fjord, Aurora, Cocoa; FORM-DARK for a new window |
| Appearance | Accent | ten colours, FormDepth's red orange first (the accent for a new window), or any colour with the picker; text on the accent turns black or white, whichever reads |
| Appearance | Density | Compact, Standard or Comfortable |
| Appearance | Interface size | 75, 90, 100, 110, 125 or 150%, or your own from 50 to 200%; Ctrl or Cmd with `=`, `-` and `0` (Zoom In, Zoom Out and Actual Size in the View menu) change it anywhere in the window |
| Agents | Agent dock | show or hide the dock |
| Agents | Agent dock tour | Show Agent Dock Tour Again; by itself the short tour comes only the first time the dock is opened |
| Agents | Outside agents | how Claude Code, Codex, OpenCode, Grok Build, Cursor and Antigravity reach FormDepth outside the window |
| Providers | Provider, address, model, key | the language model the Assistant uses, and turning the Assistant on (see The Assistant above) |

AMOLED Black keeps every surface it can pure black, for screens that turn black pixels off. The light and dark switch in the top bar goes between Light and the dark theme you used last.

## Keys

| Key | Does |
| --- | --- |
| Ctrl+K (Cmd+K) | Search Commands |
| Ctrl+Comma (Cmd+Comma) | Preferences |
| Ctrl+Z (Cmd+Z) | Undo |
| Ctrl+Shift+Z (Shift+Cmd+Z) | Redo |
| Ctrl+J (Cmd+J) | Agent dock |
| F1 | Manual |
| Ctrl+O (Cmd+O) | Choose pictures or videos to add |
| Ctrl+Enter (Cmd+Enter) | Make the chosen picture's depth map |
| Ctrl+1 to Ctrl+4 (Cmd+1 to Cmd+4) | Depth, Library, Video, 3D |
| Space, Left, Right, Home, End, I, O | in Video: play, step, the range's ends, set the range |
| Backslash | in Video: show the whole clip on the timeline |
| Shift-click, Alt-click | with a mask tool: a point to leave out |
| Escape | with the Depth mask tool: forget the clicks |

On Linux and Windows, Alt goes to the menu bar, Alt with a menu's first letter opens it, and F10 opens File. In a menu, the arrow keys move between rows, Right opens a submenu or goes to the next menu, Left goes back, Home and End go to the first and last row, typed letters jump to a row, and Escape steps back; a menu longer than the room under the bar scrolls, and a small pill at its bottom says more rows are below.
