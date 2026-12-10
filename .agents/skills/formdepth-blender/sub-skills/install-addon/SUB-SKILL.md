---
name: install-addon
description: Gets the FormDepth Link add-on into Blender and connected to FormDepth. Use when the person has no FormDepth tab in Blender's sidebar, the add-on will not install or enable, Import Latest says FormDepth is not running, or FormDepth runs with a moved data folder.
---

# Install the FormDepth Link add-on

## Get it

The add-on ships with FormDepth; it is never downloaded from anywhere else.

| Where | How |
| --- | --- |
| FormDepth's window | Depth module, Geometry and links, Blender, the Add-on button saves `formdepth_link-[version].zip` |
| The engine | `GET /api/integrations/blender` with the window key, which is what the button calls |
| The checkout | zip the folder `integrations/blender/formdepth_link/` with its files at the zip's top |

## Install

1. Blender 5.2 or later (tested on 5.3). Edit, Preferences, Extensions, the menu at the top right, Install from Disk, then the zip.
2. It installs as an extension named FormDepth Link and is enabled.
3. The 3D Viewport's sidebar (N) gains a FormDepth tab: Import Latest, Import Project Item, and the Live toggle.

## Connect

The add-on finds FormDepth through FormDepth's data folder, where a running FormDepth keeps `engine.json` (its address) and `agent.token` (its agent key, good for `/mcp` only). Nothing is typed in when the folder is the default:

| System | Default data folder |
| --- | --- |
| macOS | `~/Library/Application Support/FormDepth` |
| Windows | `%APPDATA%/FormDepth` |
| Linux | `$XDG_DATA_HOME/FormDepth`, or `~/.local/share/FormDepth` |

When FormDepth runs with `FORMDEPTH_DATA_DIR`, as a portable build, or from a checkout set up that way, the person sets FormDepth data folder in the add-on's preferences (Edit, Preferences, Add-ons, FormDepth Link). `formdepth_status` gives the folder FormDepth is using.

## Preferences

| Setting | Default | What it does |
| --- | --- | --- |
| FormDepth data folder | empty (the default above) | where to find `engine.json` and `agent.token` |
| Match render size | on | sets the scene's render size to the picture's so the camera frames it as taken |
| Point size | 2 mm | the radius of each point of a point cloud |
| Interval | 1.5 s | how often Live asks for a new send |

## Check

Import Latest with FormDepth closed says FormDepth is not running and names the folder it looked in. With FormDepth open and nothing sent yet it says to use Send to Blender. Either message means the add-on is installed and reading the right place.
