# Depth and Develop

The depth subsystem turns a picture into a depth map and writes it in the formats asked for, then lets the person develop that map again from its raw values with tone settings, a colour map and a mask. Each model family has its own runner; one job worker runs every depth job in turn; a memory check refuses a run before it can exhaust the computer.

## Layout

| Path | What lives there |
| --- | --- |
| `backend/app/depth/service.py` | `check` (model, task, licence, runtime), `size_for`, the runner for a model, `estimate`, `fits` (the memory check), `write_all`, `unload` |
| `backend/app/depth/jobs.py` | the one job worker: `submit`, `stop`, `status`, pictures and video ranges, `depth` events |
| `backend/app/depth/onnx_runner.py` | Depth Anything V2 Small on ONNX Runtime (and, on Android, handing the session to the window) |
| `backend/app/depth/v2_runner.py`, `backend/app/depth/da3_runner.py`, `backend/app/depth/moge_runner.py` | the PyTorch runners for V2 Base and Large, Depth Anything 3 and MoGe-2 |
| `backend/app/depth/memory.py` | the memory estimate: at most 60% of memory and 85% of what is free |
| `backend/app/depth/result.py`, `backend/app/depth/normalise.py` | a run's raw values and their normalisation to near-white |
| `backend/app/depth/writers.py` | 16-bit and 8-bit PNG, 32-bit TIFF, EXR, colour PNG, normal PNG, alpha PNG |
| `backend/app/depth/exr.py` | the EXR writer |
| `backend/app/depth/adjust.py`, `backend/app/depth/colour.py` | the Adjust tone (smoothing, near, far, gamma, contrast, brightness, levels, invert) and the colour maps |
| `backend/app/depth/develop.py` | `render`: write a result again with settings, colour maps and a mask |
| `backend/app/depth/window_infer.py` | Android only: hands an ONNX run to the window through `/api/infer` |
| `backend/app/cmd/commands/depth.py`, `backend/app/cmd/commands/export.py` | the depth, develop and export commands |
| `frontend/src/ui/run-bar.ts`, `frontend/src/ui/adjust-panel.ts`, `frontend/src/ui/develop-panel.ts`, `frontend/src/ui/tone.ts` | the window side: the run bar, Adjust, Develop, and the window's copy of the tone formula |

## How it works

1. `depth.run` checks the model with `service.check` (installed, accepted, right task, runtime ready) and submits a job.
2. The worker loads the picture, works out the input size, and calls `service.fits` with the picture's size. A run that would not fit is refused with `input_too_large` and the largest size that fits (`range_too_long` for a video range).
3. The runner returns raw values, which are normalised (near white) and written by `write_all` in each ticked format into a result folder inside the item's folder. EXR keeps the model's own numbers (metres for metric models).
4. The window colours the map itself through the Adjust tone table and a colour ramp, so changing either never fetches from the engine.
5. Develop (`develop.render`) reads the run's raw values again and writes new files into the result's developed folder, through a mask when one is chosen (with an alpha matte beside it).

## The contract

1. The window's tone (`frontend/src/ui/tone.ts`) must stay the same formula as `backend/app/depth/adjust.py`. Change both or neither.
2. Every depth run passes `service.fits` before it loads a frame. Keep it in front of any new runner or video path.
3. A new runner lives in `backend/app/depth/`, never in `backend/vendor/`; vendored files are never edited.
4. Write results inside the item's folder, recorded relative to it.
5. Long work stays on the job worker; the command answers at once.

## Gotchas

- On a Mac the graphics chip shares memory, and the cost grows with the square of the input size: V2 Large needs about 2.4 GB at its own size on a 1920 by 1080 picture and about 12 GB at 1022. With an NVIDIA card the check does not apply. `FORMDEPTH_MEMORY_GUARD=off` turns it off.
- A flat picture is refused with `flat_map`; a batch goes on with the rest.
- Depth Anything 3's default size is 504, V2's 518.

## Related

[[Models-and-Runtime]] · [[Masks-and-Video]] · [[Geometry-and-Bridges]] · [[Manual-Depth-and-Masks]]
