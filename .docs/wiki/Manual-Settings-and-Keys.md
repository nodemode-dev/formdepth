# Settings and Keys

Every preference FormDepth has, the menus that change the window, and every keyboard shortcut.

## Opening Preferences

The gear in the top bar, Preferences at the foot of Home's side panel, File, Preferences (Linux and Windows), FormDepth, Preferences (macOS), or Ctrl+Comma (Cmd+Comma on a Mac).

The section names sit in a rail on the left. Click a name, or use the arrow keys, Home and End in the rail, to go to a section; click a section's heading to fold it; the button under the names folds the rail down to its icons.

## Sections

| Section | Setting | What it does |
| --- | --- | --- |
| General | Open on Home when FormDepth starts | on by default; off opens the workspace at the next start |
| General | Use the desktop's titlebar (Linux only) | on: your desktop draws the titlebar and FormDepth's menus sit in a row under it; off: FormDepth draws its own titlebar with the menus inside. Kept for the next start. Also View, Use the Desktop's Titlebar |
| General | Add to the applications menu (AppImage) | Linux AppImage only: puts FormDepth with its icon in your desktop's applications menu and keeps the entry pointing at the file when it moves. Off removes the entry |
| General | Reset All Preferences | click twice to put back theme, accent, density, the Home side panel and the panels. Your projects are kept |
| Appearance | Theme | twenty-six themes, FORM-DARK first: FORM-DARK, Studio Dark, NodeMode Dark, Light, GitHub Dark, Midnight Blue, Forest, Ember, Violet Haze, Slate, Mono Ink, Sand, Deep Ocean, Rose Noir, Terminal Green, High Contrast, AMOLED Black, Paper, Mist, Sage, Blossom, Graphite, Dusk, Fjord, Aurora, Cocoa. The same setting as the other Form apps |
| Appearance | Accent | ten colours, FormDepth's red orange first, or any colour with the picker; text on the accent turns black or white, whichever reads |
| Appearance | Density | Compact, Standard or Comfortable |
| Appearance | Interface size | 75, 90, 100, 110, 125 or 150%, or your own from 50 to 200% |
| Agents | Agent dock | **Show or Hide** the dock |
| Agents | Agent dock tour | **Show Agent Dock Tour Again**; by itself the short tour comes only the first time the dock is opened |
| Agents | Outside agents | how agent programs outside the window reach FormDepth (`./formdepth run mcp`, `./formdepth agents install`) |
| Providers | provider, address, model, key, the Assistant switch | see [[Manual-Assistant-and-Agents]] |

AMOLED Black keeps every surface it can pure black. The light and dark switch in the top bar (and View, Switch Light and Dark) goes between Light and the dark theme you used last.

## Menus that change the window

| Menu row | Does |
| --- | --- |
| View, Home and View, Workspace | Home, or the four modules |
| View, Depth, Library, Video, 3D | switch module (Ctrl+1 to Ctrl+4) |
| View, Zoom In, Zoom Out, Actual Size | interface size, 10% a step, 50 to 200% |
| View, Switch Light and Dark | the theme switch |
| View, Use the Desktop's Titlebar | Linux only |
| Edit, Search Commands | find any command by name |

## Keyboard shortcuts

On a Mac read Cmd for Ctrl and Option for Alt.

| Key | Does |
| --- | --- |
| Ctrl+K | Search Commands |
| Ctrl+Comma | Preferences |
| Ctrl+Z | Undo |
| Ctrl+Shift+Z | Redo |
| Ctrl+J | Agent dock |
| F1 | Manual |
| Ctrl+O | Add pictures or videos |
| Ctrl+Enter | Make the chosen picture's depth map |
| Ctrl+1, Ctrl+2, Ctrl+3, Ctrl+4 | Depth, Library, Video, 3D |
| Ctrl+=, Ctrl+-, Ctrl+0 | Zoom In, Zoom Out, Actual Size (interface size) |
| Space, Left, Right, Home, End, I, O | in Video: play, step a frame (Shift: ten), the range's ends, set the range |
| Backslash | in Video: the whole clip on the timeline |
| Shift-click, Alt-click | with a mask tool: a point to leave out |
| Escape | with the Depth mask tool: forget the clicks |
| Alt-click a section heading | keep only that section open |

FormDepth never takes the system's or text editing's own keys (Ctrl+Q, Ctrl+W, Ctrl+C, Ctrl+V, Ctrl+X, Ctrl+A and the like): a command asking for one gets no key.

On Linux and Windows, Alt goes to the menu bar, Alt with a menu's first letter opens it, and F10 opens File. In a menu, the arrow keys move between rows, Right opens a submenu or goes to the next menu, Left goes back, Home and End go to the first and last row, typed letters jump to a row, and Escape steps back. A menu longer than the room under the bar scrolls, and a small pill at its bottom says more rows are below.

## The titlebar

- **Linux and Windows:** FormDepth draws its own titlebar: the menus, the name in the middle, minimise, maximise or restore and close at the right. Drag it to move the window, double-click to maximise, resize from any edge.
- **macOS:** the menus are only in the menu bar at the top of the screen, never in the window.

## Related

[[User-Manual]] · [[Manual-Assistant-and-Agents]] · [[Window]]
