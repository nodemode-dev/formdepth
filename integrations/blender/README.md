# FormDepth Link for Blender

A Blender add-on that brings what FormDepth sends to Blender into the scene: a plane of the picture's shape displaced by its depth map, a textured relief mesh, or a point cloud, each with a camera matched to the picture.

## Install

1. In FormDepth, the Blender add-on button (Depth module, Send) saves `formdepth_link-<version>.zip`, or zip this folder yourself.
2. In Blender, Edit > Preferences > Extensions, then Install from Disk, and pick the zip.
3. The 3D Viewport's sidebar (N) has a FormDepth tab.

Tested with Blender 5.3.0. FormDepth must be running (the window, `./formdepth`, or the desktop app). The add-on finds it through FormDepth's data folder, where FormDepth writes its address (`engine.json`) and its window key (`session.token`) while it runs. Left empty in the add-on's preferences, the data folder is FormDepth's default for the system (Application Support/FormDepth on macOS, AppData/Roaming/FormDepth on Windows, ~/.local/share/FormDepth on Linux); set it when FormDepth runs with `FORMDEPTH_DATA_DIR` or as a portable build.

## Use

- In FormDepth, Send to Blender writes the chosen result as a plane, a mesh or points.
- **Import Latest** brings in the last send.

A plane is a grid of the picture's aspect, one unit high, standing upright facing the camera, with a Displace modifier reading FormDepth's 16-bit depth map (near is high) at the strength FormDepth sent, and the picture as its material. The modifier stays live, so its strength can be changed in Blender. The camera stands in front of the plane at the distance where its field of view frames the plane exactly, with its focal length set on a 36 mm sensor from FormDepth's camera for that picture; the scene's render size is set to the picture's (turn off Match render size in the preferences to keep yours). Bringing in the same send again updates the plane and its camera in place.

## How it talks

The add-on posts to FormDepth's command route on this computer (`POST /api/commands/run` with `{"name", "params"}` and the window key in `X-FormDepth-Token`) and reads files from FormDepth's hand-off folder (`handoff/blender/` in its data folder):

- `bridge.blender_latest` gives the last send: item, result, `what` (plane, mesh or points), `files`, `camera` (normalised intrinsics, field of view, size), `lensMm`, `aspect`, `units` and a `stamp` that changes with each send.

Blender is z up; FormDepth's planes and files are y up (glTF's convention), so a picture's up is Blender's +Z and the camera looks along +Y, the same turn Blender's glTF importer makes.

## License

Apache-2.0, like the rest of FormDepth, and written for FormDepth: no Blender code is copied into it. Blender's license page asks that published add-ons using its Python API be under a GPL-compliant license; the Apache Software Foundation records that the FSF considers Apache-2.0 compatible with GPL version 3, so the add-on can be combined with Blender under GPL-3.0. This is a reading of those two pages, not legal advice.
