---
name: masks
description: Cuts objects out of pictures and video frames with SAM 2.1 from clicks and boxes, reshapes masks, follows a mask through a video, and writes depth, depth video, meshes or FormVFX mattes of the subject or the background alone, through MCP or the command line. Use for mask.make, mask.redo, mask.shape, mask.remove, mask.list, mask.track, mask.stop, mask.status and the mask, mask_mode and fit parameters of the exports.
---

# Masks

Start with `formdepth_status` (`sub-skills/connect-and-status/SUB-SKILL.md`). Take every argument from `formdepth_list_commands`; this page gives the order and the traps.

## Models

Masks need a SAM 2.1 model from `formdepth_model_list` (task `mask`), downloaded with the person's approval like any model. All four are free to use (Apache-2.0).

| Model | For | Needs |
| --- | --- | --- |
| `sam21-tiny` | pictures and single video frames; quick | ONNX Runtime |
| `sam21-base-plus` | the same, cleaner edges; chosen by default from 12 GB of memory | ONNX Runtime |
| `sam21-tiny-video`, `sam21-base-plus-video` | following a mask through a video with SAM 2.1's memory | the torch runtime |

Without a video model, `mask.track` still works by masking each frame again from the last one; it drifts more and says so in its answer (`how: reprompt`).

## Making a mask

1. Read the picture's size from `formdepth_project_list` (`width`, `height`), and look at it with `formdepth_view {item, kind: picture}` to place the points. Points and boxes are in the picture's own pixels, from the top left; scale from the view's size to `sourceWidth` and `sourceHeight`.
2. `formdepth_mask_make {item, points, box, frame, name}`: `points` is a list of `[x, y]` to keep and `[x, y, false]` to leave out (up to 32); `box` is `[x0, y0, x1, y1]`; give points, a box or both. For a video, `frame` is the frame number from 0; leave it out for a picture. The first mask of a picture or frame takes a few seconds while SAM reads it.
3. Check the answer: `score` (0 to 1) and `area` (the share of the picture covered). A score under about 0.8, or an area near 0 or 1, usually means the click missed; add a point to leave out what was taken by mistake and use `formdepth_mask_redo {item, mask, points, box}`, which keeps the id and name. `formdepth_view {item, kind: overlay, mask}` shows what was taken.
4. `formdepth_mask_shape {item, mask, grow, feather, invert, name}` changes the edge without running SAM: `grow` -64 to 64 pixels, `feather` 0 to 64, `invert` keeps everything but the object.

## Following a mask through a video

`formdepth_mask_track {item, mask, first, last}` follows a video mask from the frame it was drawn on through `first` to `last` (at most 600 frames; the range must hold the drawn frame). It answers at once; poll `formdepth_mask_status`, no more than every few seconds, until `running` is null, then read the mask's `track` in `formdepth_project_list`. About 3 seconds a frame on a CPU: say how long before a long range. `formdepth_mask_stop` discards the unfinished track and keeps an earlier one, which a new track replaces only when it finishes. Redoing the mask deletes its track.

## Using a mask

These take `mask` (the id), `mask_mode` (`subject` or `background`) and `fit` (stretch the depth range over the masked part):

| Command | What the mask does |
| --- | --- |
| `formdepth_depth_develop` | PNG and TIFF values multiplied by the mask, EXR NaN outside, the colour PNG with the mask as its alpha, and an `_alpha.png`, in `developed/[mask]-[mode]/` |
| `formdepth_video_export` | each frame cut by its own followed mask; the mask must have been followed over every frame of the run, or it is refused |
| `formdepth_geometry_export` | only the masked points and triangles are written |
| `formdepth_bridge_send_blender`, `formdepth_bridge_send_formsculpt` | a mesh or points of only the masked part |

`formdepth_bridge_send_formvfx {item, what: mask, mask}` sends the mask itself to FormVFX as a grey matte, or a followed video mask as a matte sequence.

## Traps

- A mask is drawn on the picture as it is displayed upright; use the size `project.list` gives, not the file's own.
- Removing a mask (`formdepth_mask_remove`) keeps depth files already written through it.
- One mask is followed at a time; a second `mask.track` is refused until the first ends.
- Mask commands are not undo steps.
