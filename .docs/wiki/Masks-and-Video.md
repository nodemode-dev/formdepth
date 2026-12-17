# Masks and Video

Masks come from SAM 2.1: encode a picture once, decode a mask per click or box, refine it, and apply it to every export. Video is read and written by the person's own FFmpeg; Video Depth Anything makes depth for a range of frames, and SAM 2.1 follows a mask through it.

## Layout

| Path | What lives there |
| --- | --- |
| `backend/app/masks/onnx_sam.py` | SAM 2.1 on ONNX Runtime: encode once, decode per click |
| `backend/app/masks/segment.py` | the model choice, four kept encodings, making and reshaping masks |
| `backend/app/masks/refine.py` | Grow, Invert, Feather into the alpha |
| `backend/app/masks/apply.py` | the cut that develop, video and geometry exports share |
| `backend/app/masks/track.py` | following a mask through video on its own worker: SAM 2.1's memory with PyTorch, re-prompting each frame without |
| `backend/app/cmd/commands/masks.py` | the mask commands, declared `unlocked` |
| `backend/app/cmd/mask_params.py` | `mask`, `mask_mode` and `fit`, shared by every export |
| `backend/app/video/ffmpeg.py` | finding FFmpeg and FFprobe; refusing with `ffmpeg_missing` and the install line |
| `backend/app/video/frames.py` | reading a video's frames once when it is added |
| `backend/app/video/depth.py`, `backend/app/video/vda_runner.py` | video depth with Video Depth Anything (32 frames at a time, steadied) |
| `backend/app/video/export.py` | MP4, PNG sequences and EXR frames |
| `backend/app/video/shims/` | a stand-in for `easydict`, found by path |
| `frontend/src/ui/masks-panel.ts`, `frontend/src/ui/mask-state.ts` | the Masks panel; the selected mask, Whole, Subject or Background, and Fit, read by every module through `maskChoice` |
| `frontend/src/ui/video-module.ts`, `video-state.ts`, `video-timeline.ts`, `video-panels.ts`, `video-masks.ts`, `video-export.ts`, `frame-cache.ts` | the Video module |

## How it works

A mask is kept in the project beside results, and its files in the item's masks folder. The window sends clicks or a box; `segment.py` reuses a kept encoding when it has one (four are kept), decodes, and returns the mask with its score. Grow, Feather and Invert change the alpha. Every export that takes `mask`, `mask_mode` and `fit` cuts through `apply.py`, so a mask means the same in Develop, Video export and geometry.

Video frames are read once with FFmpeg when a video is added. Video depth runs on the job worker; a new run with the same model and size replaces the last. Following a mask runs on its own worker: with PyTorch and a SAM 2.1 video model it uses SAM 2.1's memory, otherwise it masks each frame again from the previous result. In the window, frames go through `FrameCache` and are decoded off screen before they replace what is shown.

## The contract

1. FFmpeg and FFprobe are never bundled, linked or downloaded by FormDepth. Find the person's copies and run them as separate programs.
2. Mask commands that may take seconds are `unlocked` and guard their own state.
3. Every model has a `task`; `service.check(model_id, task=...)` refuses the other task, and a depth model marked `video` is refused for pictures.
4. The mask layer and tool reach the Video stage through `video-state.ts`.
5. A followed mask must cover the whole run before "Write through the mask" applies to a video export.

## Gotchas

- FFmpeg is found where the package managers put it without a restart (backend log, v0.8.0); the FFmpeg card's Look again re-checks.
- Video and following a mask are not available on Android; they refuse with `not_on_android`.
- SAM 2.1's video tracking needs PyTorch and is slow on a CPU.

## Related

[[Depth-and-Develop]] · [[Geometry-and-Bridges]] · [[Manual-Library-and-Video]] · [[Manual-Depth-and-Masks]]
