# FormDepth manual

How to use FormDepth's window, part by part. This page follows the version on `main`; at 0.3.0 FormDepth makes depth maps from pictures, and masks, video and 3D arrive from 0.4.0.

## The window

| Part | Where | What it is for |
| --- | --- | --- |
| Top bar | the top edge | the menu, the app's name, Home, Undo, Redo, Search Commands, the light and dark switch, Preferences and the agent dock |
| Home | over the side panel and the main area | starting a project, recent projects and the models |
| Workspace | the side panel and the main area | the work itself |
| Agent dock | at the bottom or the right | a terminal and the agent programs, each connected to FormDepth |
| Status bar | the bottom edge | whether the engine is connected, the last message, the version |

## Home

FormDepth opens on Home. Its side panel has three pages and two ways out:

- **Start**: Choose files and Open a folder, this computer's project with its picture and map counts, and what FormDepth makes, with the version that brings each.
- **Recent projects**: the one project this version keeps on this computer.
- **Models**: every model FormDepth can download, in two groups, with Download, Cancel and Remove.
- **Workspace** leaves Home; so do Home in the top bar and Open the workspace.
- **Claude Code, Codex, Cursor, Antigravity** opens the agent dock.

Drag the side panel's edge to make it wider or narrower, or use the tab on its edge to hide it; FormDepth remembers both. In a window narrower than 720 pixels the pages are a row at the top instead.

## Models

No model comes with FormDepth. Each card names the model, its family, a badge for its group, its licence (a link to the licence's text), its size and its Hugging Face repository at the revision FormDepth downloads (a link to the model card).

- **Free to use** models allow any use, commercial work included: Depth Anything V2 Small and Depth Anything 3 Small, Base, Large 1.1, Mono Large and Metric Large.
- **Your choice** models are for non-commercial use only (CC BY-NC 4.0): Depth Anything V2 Base and Large, Depth Anything 3 Giant 1.1 and Nested Giant Large 1.1. Read the licence, then tick the box on the card to accept it; Download stays off until you do. Untick it to withdraw. Only you can tick it: an agent cannot.

Download shows a bar and how much has arrived. Cancel keeps what arrived, and the next Download continues from there. Every file is checked against its SHA-256 before it counts; a file that does not match is deleted and the card says so. Remove deletes the model's files from this computer.

V2 Small runs on ONNX Runtime; every other model needs PyTorch. Install them once from a terminal: `./formdepth install-ml` for ONNX Runtime and the imaging packages, `./formdepth install-ml --torch` for PyTorch as well. The run bar offers only models that are installed, accepted when they need to be, and can run.

## Workspace

Drop pictures (PNG, JPEG, WebP, BMP, TIFF) anywhere on the window, or use Choose files (Ctrl+O, Cmd+O on a Mac) or Open a folder. FormDepth copies each into its project, so moving the original later does not lose its maps.

| Part | What it does |
| --- | --- |
| Run bar | the model, the input size (empty means the model's own: 518 for V2, 504 for Depth Anything 3; larger is finer and slower, 140 to 2016), the files to write, Make depth (Ctrl+Enter), All pictures and Stop, with the job's progress |
| Pictures | the project's pictures with their size and how many maps each has; click or use the arrow keys to choose one, the bin removes it from the project |
| Stage | the chosen picture and its depth map; scroll to zoom about the pointer, drag to move, double-click to fit |
| View | Depth, Picture, Wipe (drag the divider) or Side by side, the zoom and Fit |
| Colour map | 170 maps, each also reversed, with a filter; the choice recolours the map at once |
| Histogram | how the depth values spread, far on the left and near on the right, in the chosen colours |
| Export | copies the shown map's files to the folder typed above it (`~` is your home folder) |
| Depth maps | every map made for the chosen picture: its model, input size, time, unit and number of files; click one to show it |

The files, written beside each picture in the project and named after it:

| File | Holds |
| --- | --- |
| `_depth16.png` | 16-bit greyscale, near white, from 0 to 65535 |
| `_depth32.tiff` | 32-bit float, near white, from 0 to 1 |
| `_depth8.png` | 8-bit greyscale, near white |
| `_depth_raw.exr` | the model's own numbers: metres for Metric Large and Nested, relative values otherwise |
| `_depth_<map>.png` | the map through the chosen colour map |

A picture with no depth to measure (one flat colour) is refused with `flat_map` and the rest of a batch goes on. From a terminal, `./formdepth cli depth run PICTURE... --model da3-small` writes the same files beside the pictures, or into `--out DIR`.

## Preferences

Open it with the gear in the top bar, Preferences at the foot of Home's side panel, or Ctrl+Comma (Cmd+Comma on a Mac).

The section names float in a rail to the left, joined to the panel by a wire that follows the section you are in. Click a name, or use the arrow keys, Home and End in the rail, to go to a section; click a section's heading to fold it; the button under the names folds the rail down to its icons.

| Section | Setting | What it does |
| --- | --- | --- |
| General | Open on Home when FormDepth starts | on by default; off opens the workspace at the next start |
| General | Reset All Preferences | click twice to put every preference of this window back; your projects are kept |
| Appearance | Theme | sixteen themes: Studio Dark, NodeMode Dark, Light, GitHub Dark, Midnight Blue, Forest, Ember, Violet Haze, Slate, Mono Ink, Sand, Deep Ocean, Rose Noir, Terminal Green, High Contrast, AMOLED Black |
| Appearance | Accent | nine colours, orange first, or any colour with the picker |
| Appearance | Density | Compact, Standard or Comfortable |
| Agents | Agent dock | show or hide the dock |
| Agents | Outside agents | how Claude Code, Codex, Cursor and Antigravity reach FormDepth outside the window |

AMOLED Black keeps every surface it can pure black, for screens that turn black pixels off. The light and dark switch in the top bar goes between Light and the dark theme you used last.

## Keys

| Key | Does |
| --- | --- |
| Ctrl+K (Cmd+K) | Search Commands |
| Ctrl+Comma (Cmd+Comma) | Preferences |
| Ctrl+Z (Cmd+Z) | Undo |
| Ctrl+Shift+Z (Shift+Cmd+Z) | Redo |
| Ctrl+J (Cmd+J) | Agent dock |
| Ctrl+O (Cmd+O) | Choose pictures to add |
| Ctrl+Enter (Cmd+Enter) | Make the chosen picture's depth map |

In the menu, the arrow keys move between rows and Home and End go to the first and last; a menu longer than the room under the bar scrolls, and a small pill at its bottom says more rows are below.
