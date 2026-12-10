---
name: depth-and-models
description: Lists, downloads and removes FormDepth's depth models, adds pictures to its project, makes depth maps and exports them through MCP or the command line. Use for model.*, runtime.*, project.*, depth.*, export.result, cli depth run, and the refusals licence_not_accepted, model_not_installed, runtime_missing and flat_map.
---

# Depth and models

Start with `formdepth_status` (`sub-skills/connect-and-status/SUB-SKILL.md`). Every command below is in the live catalogue; take arguments from `formdepth_list_commands`, not from memory.

## Models

`formdepth_model_list` (read only) gives each model: `id`, `title`, `group` (`free` or `choice`), `licence`, `size`, `repo` and `revision`, `task` (`depth` or `mask`), `videoOnly`, `geometry`, and its state here: `installed`, `have`, `accepted`, `downloading`, plus `needs` (`onnx` or `torch`) and `runtimeReady`. Take the ids from it; the list below is a guide.

| Group | Models | What you may do |
| --- | --- | --- |
| free | depth: `dav2-small`, `da3-small`, `da3-base`, `da3-large`, `da3-mono-large`, `da3-metric-large`, `moge2-small`, `moge2-base`, `moge2-large`; video only: `vda-small`; masks: the SAM 2.1 models | download and run, with the person's approval (downloads are asked every time) |
| choice | `dav2-base`, `dav2-large`, `da3-giant`, `da3-nested` | name them and explain their licence (CC BY-NC 4.0, non-commercial); never accept it. Only the person can, with the box on the model's card in the window. `model.accept_licence` is refused over MCP and the command line before anything is asked. |

- `formdepth_model_download {id}` is asked of the person every time, then answers at once with `downloading`; the window shows progress. Poll `formdepth_model_get {id}` for `installed`, no more than every few seconds. Large models are gigabytes: say the size before you start.
- `formdepth_model_cancel {id}` keeps what arrived; the next download continues. `formdepth_model_remove {id}` deletes the files.
- V2 Small and the SAM 2.1 picture models need ONNX Runtime, which every installed FormDepth carries; every other model needs PyTorch (MoGe-2 also SciPy). `formdepth_depth_runtime` says what the engine has, and `runtimeReady` on a model says whether it can run now.
- PyTorch is a separate install of about 1 GB on CPU (more with CUDA): `formdepth_runtime_install {build}` is asked of the person every time, then answers `installing`; `build` is `default` or `cpu` (the small CPU-only build on Linux and Windows). Say the size and ask which build before you call it. Poll `formdepth_depth_runtime {fresh: true}` no more than every 15 seconds; `torch.installing` is true while it runs and `torch.present` true when done, with no restart. In an installed app it needs a Python of the engine's version on the computer (`python` in the report); when the install fails for want of one, tell the person which version to install. `formdepth_runtime_cancel` stops it.

## Pictures and depth

1. `formdepth_project_add {path}` copies a picture into the project (PNG, JPEG, WebP, BMP, TIFF) and answers its item id (`i3`). `path` is a full path inside the agent folder `formdepth_folders` names; for a picture elsewhere, ask the person to add it in the window; videos are added the same way (`sub-skills/video-3d-and-formvfx/SUB-SKILL.md`). `formdepth_project_list` gives every item and its results.
2. `formdepth_depth_run {model, items, input_size, formats, colour_map, near_white}`: only `model` is required. `items` is `all` or ids separated by commas. `formats` defaults to `png16,tiff32`; also `png8`, `exr` (the model's own values, metres for the metric models and MoGe-2) and `colour`. It answers `{job}` at once.
3. `formdepth_depth_status` until the job's status is `done`, `stopped` or `failed`; `formdepth_depth_stop` ends it after the current picture.
4. `formdepth_project_list` again: each result has `id` (`model@size`), `files`, `kind`, `unit`, `low`, `high` and `seconds`. `formdepth_view {item, result}` shows the map as an image.
5. `formdepth_export_result {item, folder, result}` copies the files out, named `[picture]_[model]-[size]_depth...`, into `folder`: a full path to a new or empty folder inside the agent folder `formdepth_folders` names.

Without the engine, the command line does a whole run in one step and writes beside each picture: `./formdepth cli depth run photo.jpg --model da3-small --formats png16,tiff32,exr --out ~/maps`.

## Refusals

| Starts with | Means | Do |
| --- | --- | --- |
| `licence_not_accepted` | a your-choice model whose licence the person has not accepted | tell the person; offer a free model instead |
| `model_not_installed` | the model is not downloaded | `formdepth_model_download`, with the person's approval |
| `runtime_missing` | ONNX Runtime or PyTorch is not installed in the engine | for PyTorch, offer `formdepth_runtime_install`; otherwise give the person the step from the message |
| `flat_map` | the picture has one value everywhere | skip it; the rest of a batch goes on |
| `input_too_large` | the run would need more memory than this computer can spare | use the input size the message names, or the model's own (leave `input_size` empty); never retry larger |
| `range_too_long` | Video Depth Anything would hold more frames in memory than fit | run the video in the parts the message names, with `first` and `last`, or use a picture model |

Leave `input_size` empty unless the person asks for more detail. Memory grows with the square of the picture's area, and on a Mac the graphics chip shares the computer's memory, so a run that is too large slows or stops the whole computer; FormDepth refuses those before they start.

## Traps

- A file in the project is a copy; `project.remove` never touches the original, and `project.clear` removes every picture and map in one step, with no undo.
- The 16-bit PNG and float TIFF are 0 to 1 near white, scaled per picture: they compare shapes, not distances. For distances use a metric model and its EXR.
- One depth job runs at a time; a second is queued behind it.
