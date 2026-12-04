---
name: send-and-import
description: Sends a FormDepth depth result to Blender as a displaced plane, textured relief mesh or point cloud with a matched camera, and brings it in with Import Latest, Import Project Item or Live. Use for formdepth_bridge_send_blender, formdepth_bridge_blender_latest, and choosing between plane, mesh and points.
---

# Send to Blender and bring it in

Start with `formdepth_project_list` for the item and result; the add-on must already be installed (`sub-skills/install-addon/SUB-SKILL.md`).

## Choose the kind

| `what` | Arrives as | Choose it for |
| --- | --- | --- |
| `plane` (default) | a grid of the picture's aspect, one unit high, standing upright, with a live Displace modifier reading FormDepth's 16-bit depth map and the picture as its material | quick parallax shots, camera moves close to the original view, adjusting the relief in Blender |
| `mesh` | a GLB relief: the picture as its texture, FormDepth's normals, decimated to 400,000 triangles by default | sculpting, booleans, physics, export from Blender |
| `points` | a GLB point cloud shown through a geometry-nodes modifier (Mesh to Points, then the picture's colours) | scans, particle work, metric layout checks |

A metric result (MoGe-2, Depth Anything 3 Metric) with `metric: true` (the default) places a mesh or points in metres in front of a camera at the origin. Otherwise everything is a relief: the picture one unit high, raised toward the camera by `scale` (0.3 by default, at most 2).

## Send

`formdepth_bridge_send_blender {item, result, what}` with, as needed:

| Parameter | For |
| --- | --- |
| `scale` | relief height for the nearest point, in picture heights |
| `metric` | `false` to get a relief from a metric result |
| `decimate` | a mesh's triangle limit (0 keeps all); lower for a lighter scene |
| `mask`, `mask_mode` | mesh or points of only a mask's part (`subject` or `background`); a plane refuses a mask |
| the adjustments | the same tone settings the window's Adjust section has |

FormDepth asks the person in its window every time. The answer is the send's record: `key` (item, result and kind), `files`, `camera`, `lensMm`, `aspect`, `size`, `units` and `stamp`. `formdepth_bridge_blender_latest` reads the same record later.

## Bring it in

Tell the person which of these to use, in one line:

| In Blender's FormDepth tab | Does |
| --- | --- |
| Import Latest | brings in the send just made |
| Import Project Item | lets the person pick any picture and depth result from Blender itself; it asks FormDepth for the send, which also asks in FormDepth's window |
| Live | brings each new send in within a couple of seconds while it is on |

A send of the same item, result and kind updates what is already in the scene (the plane's images reload and its strength changes; a mesh is swapped into its object) instead of adding a copy. A different kind or result adds a new object beside it.

## What is set in the scene

- A camera named after the send, on a 36 mm sensor fitted to the width, its focal length FormDepth's `lensMm` and its shift from the principal point, made the scene's camera.
- For a plane or relief, the camera stands where its field of view frames the picture plane exactly; for metres, at the origin.
- With Match render size on, the scene's render size becomes the picture's, so a render through the camera lines up with the photo.
