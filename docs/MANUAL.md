# FormDepth manual

How to use FormDepth's window, part by part. This page follows the version on `main`; at 0.2.0 the work FormDepth does is still the template's list of notes, and depth, masks and 3D arrive from 0.3.0.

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

- **Start**: the drop zone for pictures, folders and video, your recent projects, and what FormDepth makes, with the version that brings each.
- **Recent projects**: every project on this computer, newest first.
- **Models**: which models are free to use and which are your choice, and how they are downloaded.
- **Workspace** leaves Home; so do Home in the top bar and Open the workspace.
- **Claude Code, Codex, Cursor, Antigravity** opens the agent dock.

Drag the side panel's edge to make it wider or narrower, or use the tab on its edge to hide it; FormDepth remembers both. In a window narrower than 720 pixels the pages are a row at the top instead.

Until projects arrive in 0.3.0, dropping files, Choose files and Open a folder say so in the status bar.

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

In the menu, the arrow keys move between rows and Home and End go to the first and last; a menu longer than the room under the bar scrolls, and a small pill at its bottom says more rows are below.
