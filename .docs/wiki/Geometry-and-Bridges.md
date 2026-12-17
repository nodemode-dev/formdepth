# Geometry and Bridges

Geometry turns a depth result into a camera, normals and a mesh or point cloud, all built in one place. Bridges hand results to other apps on the same computer: Blender, FormSculpt, FormVis and FormVFX. A bridge writes files the other app pulls, or asks the other app through its own published route; none reaches into another app or edits its files.

## Layout

| Path | What lives there |
| --- | --- |
| `backend/app/geometry/build.py` | `Options` and `make`: the one builder for `geometry.export` and every bridge |
| `backend/app/geometry/camera.py` | the camera: the result's own (MoGe-2), the picture's EXIF focal length, or a 26 mm guess |
| `backend/app/geometry/normals.py` | normals from the model, else from the depth, in OpenCV camera axes (glTF axes in files) |
| `backend/app/geometry/relief.py`, `backend/app/geometry/decimate.py` | the relief mesh and bringing it down to a triangle budget |
| `backend/app/geometry/writers.py` | GLB with texture, normals and a camera; PLY and OBJ with the intrinsics as comments |
| `backend/app/geometry/shims/` | MoGe-2's `utils3d_moge` and `huggingface_hub` stand-ins, found by path |
| `backend/app/cmd/commands/geometry.py`, `backend/app/cmd/commands/normals.py` | `geometry.export` and the normal map |
| `backend/app/bridges/blender.py` | writes into the Blender hand-off folder in the data folder |
| `backend/app/bridges/formsculpt.py` | writes `formdepth_` files into FormSculpt's GoF folder, reading its GoF format read-only |
| `backend/app/bridges/formvis.py` | writes into the FormVis hand-off folder and asks FormVis through its MCP `open_file` |
| `backend/app/bridges/formvfx.py` | the FormVFX link, 127.0.0.1 only |
| `backend/app/cmd/commands/bridges.py`, `blender.py`, `formsculpt.py`, `formvis.py` | the send commands, each `asks=True` |
| `backend/app/routers/integrations.py` | serves the Blender add-on zipped at `/api/integrations/blender` |
| `integrations/blender/formdepth_link/` | the FormDepth Link extension (`blender_manifest.toml`, `__init__.py`) |
| `frontend/src/ui/links-panel.ts`, `frontend/src/ui/depth3d.ts`, `frontend/src/ui/depth3d-panels.ts`, `frontend/src/ui/relief-scene.ts` | Geometry and links, and the 3D module (three.js, loaded the first time 3D is shown) |

## How it works

`geometry.export` and each bridge call `build.make` with `Options` (mesh or points, step, depth scale, edge cut, metres, texture, camera, normals, triangle budget, mask). The builder takes the camera, the normals and the raw depth, applies the mask cut, builds the relief, decimates it, and hands it to a writer. The window's 3D module builds its own relief from the 8-bit preview for speed; files are always written from the full values.

FormVFX is found by `FORMVFX_URL`, then its engine.json file, then port 8250, and only after its health check answers. Imports go through FormVFX's JSON-RPC route and wait for the person's approval there. FormDepth publishes its own engine.json in its data folder while running (`backend/app/core/discovery.py`), so FormVFX finds it the same way.

## The contract

1. Build geometry only through `build.make`; a new export or bridge does not get its own mesh code.
2. A bridge writes files the other app pulls, or uses that app's own published route. Never write into another app's data or edit its files; never get round its approval.
3. Every send is `asks=True`: an agent's call is asked every time, even after Always allow.
4. Bridges talk to 127.0.0.1 only.
5. The harness pack's `add-bridge` sub-skill (`skills/formdepth-harness/sub-skills/add-bridge`) has the full rules for a new bridge.

## Gotchas

- Place in metres only makes sense for maps from a metric model (MoGe-2, Depth Anything 3 Metric Large and Nested).
- FormVis adds a layer only when it runs and allows outside agents (its Preferences, Plugins); otherwise the file waits in the hand-off folder.
- None of the bridges work on Android; they refuse with `not_on_android`.
- The 3D view needs WebGL2; without it the rest of the window still works.

## Related

[[Depth-and-Develop]] · [[Masks-and-Video]] · [[Manual-3D-and-Sending]]
