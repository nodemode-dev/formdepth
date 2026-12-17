# Library and Video

The Library shows every picture and video in the project. The Video module plays a clip beside its depth, makes depth for a range of frames, follows a mask through it and exports the result. Video needs FFmpeg on the computer and, for depth, PyTorch with Video Depth Anything Small ([[Manual-Home-and-Models]]). Neither is available on Android.

## Library

Open it with View, Library, the pill in the top bar, or Ctrl+2 (Cmd+2).

| Control | What it does |
| --- | --- |
| All, Pictures, Videos | narrow the grid |
| Filter | match names as you type |
| Sort | by the order added, name, size or number of depth maps |
| Size slider | the cards' width |
| A card | click to choose it; double-click or Enter opens it in Depth (a picture) or Video (a video); the bin removes it from the project |

## Video

Open it with View, Video, Ctrl+3 (Cmd+3), or by choosing a video in the strip. Adding a video reads its frames once, which takes a few seconds per minute of video.

| Part | What it does |
| --- | --- |
| Stage | the frame under the playhead as Picture, Depth, Wipe (drag on the stage) or Side, coloured with the Depth module's Adjust settings and colour map. A note says when the frame has no depth yet |
| Transport | first and last frame of the range, previous and next frame, Play, Loop, the timecode (type a time, a frame number or seconds such as `2.5s`, then Enter) and the frame count. The menu on the right picks which depth run to show |
| Timeline | the ruler with timecode, the range as an orange bar with ends you can drag, green marks for frames already loaded, and the Picture, Depth and Mask tracks. Click or drag to move the playhead, wheel to scroll, Ctrl or Cmd with the wheel to zoom; the button at its left or Backslash shows the whole clip |
| Clip | name, size, rate, length, codec and the range |
| Depth run | the model (Video Depth Anything Small, marked steady, reads 32 frames at a time), the input size, Steadying (how much each frame leans on the one before, 0 to 0.95, 0.3 at first) and **Run the range**, with a meter. The timeline fills in as frames finish. A new run with the same model and size replaces the last one for this video |
| Export | the run as an MP4 (grey or through the colour map), a 16-bit or 8-bit PNG sequence, or EXR frames, with the Adjust settings if ticked, to the folder typed (`~/Movies/FormDepth` at first) |
| Masks | Click or Box on a paused frame, **Keep on this frame**, then **Follow In to Out** to carry the selected mask through the range. The status says whether it uses SAM 2.1's memory (with PyTorch and a SAM 2.1 video model) or masks each frame again. "Write through the mask" (Whole, Subject or Background) applies to Export once the mask has been followed over the whole run |
| FormVFX | Send depth (the run as a 16-bit sequence), Send the clip, Send mask (a followed mask as a matte sequence), and the movies and stills FormVFX has rendered, each with **Add** to bring it into the project |

## Keys in Video

| Key | Does |
| --- | --- |
| Space | play or pause (also Video, Play or Pause Video) |
| Left, Right | one frame back or forward; with Shift, ten |
| Home, End | the range's first and last frame |
| I, O | set the range's start and end at the playhead (also Video, Set In Point and Set Out Point) |
| Backslash | show the whole clip on the timeline |

## Steps: depth for part of a clip

1. Choose the video in the strip or the Library.
2. Move the playhead to where the part starts and press I; to where it ends and press O.
3. In Depth run, pick Video Depth Anything Small and press **Run the range**.
4. When the timeline's Depth track is full, choose a format in Export and press it.

A range too long for this computer's memory is refused with `range_too_long`, naming the longest range that fits.

## Related

[[User-Manual]] · [[Manual-Depth-and-Masks]] · [[Manual-3D-and-Sending]] · [[Masks-and-Video]]
