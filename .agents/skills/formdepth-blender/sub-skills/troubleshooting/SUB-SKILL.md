---
name: troubleshooting
description: Finds why a FormDepth hand-off to Blender or FormSculpt went wrong and what to do. Use when Import Latest finds nothing or the wrong send, Live does not update, the plane is flat or inside out, the mesh is huge, tiny or lying down, the camera does not frame the picture, points are invisible, or GoF shows nothing.
---

# When a hand-off goes wrong

Read before guessing: `formdepth_bridge_blender_latest` for the last send to Blender, `formdepth_bridge_formsculpt_status` for GoF, `formdepth_depth_camera {item, result}` for the camera FormDepth used, `formdepth_view` to see the depth map that was sent.

| Symptom | Likely cause | Do |
| --- | --- | --- |
| Import Latest says FormDepth is not running | FormDepth is closed, or runs on another data folder | start FormDepth; or set the add-on's FormDepth data folder to the folder `formdepth_status` gives |
| Import Latest says nothing was sent | no send since FormDepth's data folder was made | `formdepth_bridge_send_blender`, then Import Latest |
| Import Latest brings an older send | the newer send was refused in FormDepth's window | check the last answer of `formdepth_bridge_send_blender`; ask again |
| Live does not update | Live is off, FormDepth is closed (the panel says so), or the send was of the same stamp | turn Live on; send again |
| The plane is flat | Displace strength 0, or the map is flat (`flat_map` at depth time) | raise the strength in Blender, or send with a larger `scale`; check the map with `formdepth_view` |
| Near and far are swapped | a map made with `near_white: false` and developed that way | FormDepth always sends near high for a plane; make the depth again with the default, or send a mesh |
| A mesh is metres tall or tiny | metric against relief | `metric: true` places metres from a metric model; `metric: false` gives a one-unit relief |
| A mesh lies on its back | it was imported with another importer or with Y up off | bring it in through the add-on, which turns y up to Blender's z up |
| The camera does not frame the picture | the render size was not matched, or the camera was moved | turn on Match render size and import again; the camera is the scene's camera after an import |
| The view is wider or narrower than the photo | the camera was a guess (`source: guess`) | use MoGe-2 for an estimated camera, or a picture with EXIF focal length |
| Points are invisible | the geometry-nodes modifier was removed or Point size is 0 | import again, or raise Point size in the add-on's preferences |
| GoF shows nothing in FormSculpt | FormSculpt reads a different folder | compare `folder` in `formdepth_bridge_formsculpt_status` with FormSculpt's; pass `folder` on the send |
| A send is refused before asking | FormDepth's window is closed, or the person blocked agents | ask the person to open FormDepth; downloads and sends always need the window |

## Never

- Edit `latest.json`, `scene.json` or `gof.json` by hand, or copy files into the hand-off folders yourself.
- Install or update the add-on from anywhere but FormDepth's own zip.
- Retry a send the person declined.
