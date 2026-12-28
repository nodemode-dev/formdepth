---
name: video-3d-and-formvfx
description: Develops depth maps with tone and colour maps, runs depth over a video's frames, exports depth video and sequences, writes relief meshes and point clouds, and links FormDepth with FormVFX both ways, through MCP or the command line. Use for depth.develop, video.ffmpeg, video.probe, video.export, geometry.export, bridge.formvfx_status, bridge.send_formvfx, bridge.formvfx_renders, the depth.run video parameters, and the refusals ffmpeg_missing and formvfx_not_running.
---

# Video, 3D and FormVFX

Start with `formdepth_status` (`sub-skills/connect-and-status/SUB-SKILL.md`) and make the depth first (`sub-skills/depth-and-models/SUB-SKILL.md`). Take every argument from `formdepth_list_commands`; this page gives the order and the traps.

## Developing a depth map

`formdepth_depth_develop {item, result, formats, colour_map, maps, ...}` writes the map again from the run's raw values, through the same adjustments the window's Adjust section has. Every adjustment is optional and plain by default:

| Parameter | Range | What it does |
| --- | --- | --- |
| `smooth` | 0 to 24 | edge-keeping smoothing radius in pixels |
| `near`, `far` | 0 to 0.99, 0.01 to 1 | the part of the map that becomes black and white; `far` at least 0.01 above `near` |
| `gamma` | 0.2 to 5 | above 1 lifts the middle |
| `contrast`, `brightness` | -99 to 99, -100 to 100 | about the middle grey |
| `levels` | 0, or 2 to 256 | steps, for stencils and layers |
| `invert` | true or false | swaps near and far last |

`maps: default` also writes the map through the nineteen colour maps of the Default group, `maps: full` through every map once. Files land in the result's `developed/` folder; `formdepth_project_list` shows them under `developed`. `formdepth_depth_colour_maps` lists the maps with their group.

## Video

1. `formdepth_video_ffmpeg` says whether FFmpeg and FFprobe are found. FormDepth never bundles them: if they are missing, give the person the install line from the message (`ffmpeg_missing`) and stop.
2. `formdepth_project_add {path}` takes MP4, MOV, M4V, WebM, MKV and AVI up to 8 GB and reads every frame once; say that a long video takes a while. The item has `kind: video`, `fps`, `frames`, `duration` and `codec`. `formdepth_video_probe {path}` reads those without adding.
3. `formdepth_depth_run {model, items, temporal, first, last}` runs a video frame by frame. `first` and `last` are frame numbers from 0 (`last: -1` is the end); `temporal` (0 to 0.95, default 0.3) is how much each frame leans on the one before after their scales are matched, which steadies flicker. Expect a few seconds a frame on a CPU: say how long before a long run. `formdepth_depth_status` reports `frame` progress. For the steadiest depth use `vda-small` (Video Depth Anything Small, videos only, torch runtime): it reads 32 frames at a time, ignores `temporal`, reports only its start and end, and on a CPU needs more than 5 GB of memory at its full input size of 518, so offer a smaller `input_size` (280 to 392) there.
4. A second run of the same model and input size on the same video replaces the first. Run once over the whole range you need.
5. `formdepth_video_export {item, result, folder, kind, colour_map, ...}`: `mp4` (grey, or through `colour_map`), `png16` or `png8` (one numbered file per frame, numbered from frame 1) or `exr` (float values rebuilt from the 16-bit sequence and cut to the run's range, not the model's own numbers). The adjustments above apply to everything but `exr`.

## 3D

`formdepth_geometry_export {item, result, folder, kind, format, step, scale, edge, colour, colour_map, metric, ...}` writes a picture's depth as a `mesh` or `points`, in `glb` (default), `ply` or `obj`. `step` takes every n-th pixel (1 to 16, default 2; very large pictures need a larger step and the refusal says which). `scale` is the relief height in picture heights (default 0.3). `edge` leaves out triangles that would stretch from a near subject to the background (default 0.08, 0 keeps all). `colour` is `picture`, `depth` or `map` with `colour_map`. `metric: true` places points in metres, for results whose `unit` is `metres` only. Video results are not exported as geometry.

## FormVFX

FormDepth finds FormVFX through `FORMVFX_URL`, its `engine.json`, then port 8250, and only when FormVFX answers its health check. FormVFX in turn finds FormDepth through the `engine.json` FormDepth writes into its data folder while running.

- `formdepth_bridge_formvfx_status` (read only): running, the address and the version.
- `formdepth_bridge_send_formvfx {item, result, what}`, asked of the person every time: `depth` (the developed 16-bit map when there is one; for a video run, the whole 16-bit sequence), `colour`, or `picture` (the original picture or video). It answers `asking` at once: FormVFX asks the person to allow the import in its own window, and the outcome arrives later as a `bridge` event. Do not send again while it is asking.
- `formdepth_bridge_formvfx_renders` (read only): the movies and stills FormVFX has finished rendering this session, newest first. Add one with `formdepth_project_add {path}` to give it depth; image sequences are not listed.

## Refusals

| Starts with | Means | Do |
| --- | --- | --- |
| `ffmpeg_missing` | FFmpeg or FFprobe is not installed | give the person the line from the message |
| `formvfx_not_running` | FormVFX is not running on this computer | ask the person to open FormVFX, then send again |

## Traps

- Every export writes into a new or empty folder inside the agent folder `formdepth_folders` names, given as a full path; anywhere else, or a folder that already holds files, is refused before the person is asked. Say where the files are when you are done.
- A colour map file is for looking at, not for measuring: send or export `png16`, `tiff32` or `exr` when the numbers matter.
- The window's 3D view is built from the 8-bit preview for speed; the exported file uses the 16-bit values.
