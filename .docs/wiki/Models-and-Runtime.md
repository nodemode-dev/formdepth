# Models and Runtime

FormDepth ships no model weights. The model subsystem is a fixed catalogue of eighteen models, each pinned to a Hugging Face revision with every file's size and SHA-256, a downloader that resumes and verifies, a licence record that keeps non-commercial models behind the person's own consent, and an optional runtime: ONNX Runtime in every installer, PyTorch installed later on request, FFmpeg found on the computer.

## Layout

| Path | What lives there |
| --- | --- |
| `backend/app/models/catalogue.py` | the catalogue: id, title, family, runner (`onnx`, `da3`, `v2` and the rest), repository, revision, files with byte count and SHA-256, licence, task (`depth` or `mask`), metric, video and geometry flags |
| `backend/app/models/download.py` | one thread per model: resumes a partial file, hashes it, deletes a mismatch, publishes `model` events |
| `backend/app/models/licences.py` | the accepted-licence record; `licences.require` is called by download and by every run |
| `backend/app/models/store.py` | where model files live in the data folder, what is installed |
| `backend/app/cmd/commands/models.py` | `model.list`, downloads, cancel, remove, `model.accept_licence` and `model.withdraw_licence` (window only) |
| `backend/app/depth/runtime.py` | what runtime is present (`report`, `available`, `ready`, `missing`, `how`), and the PyTorch runtime folder added to `sys.path` |
| `backend/app/depth/torch_install.py` | installing PyTorch from inside the app (Standard or CPU only), with progress and cancel |
| `backend/app/cmd/commands/runtime.py` | `runtime.install` and `runtime.cancel` |
| `backend/app/video/ffmpeg.py` | finds FFmpeg and FFprobe (`FORMDEPTH_FFMPEG`, `FORMDEPTH_FFPROBE`, then the PATH and where package managers put them) |
| `backend/requirements-ml.txt` | the ONNX tier: numpy, Pillow, OpenCV, matplotlib, ONNX Runtime |
| `backend/requirements-torch.txt` | PyTorch and the Depth Anything 3 helpers |
| `frontend/src/ui/models-page.ts`, `frontend/src/ui/runtime-card.ts` | the Models page and its three runtime cards |

## How it works

The catalogue has two groups, decided by the licence the repository declares at that revision. **Free to use** (Apache-2.0, MIT, BSD) and **Your choice** (CC BY-NC 4.0 or another restricted licence). A your-choice model shows its badge and licence, is never a default and never part of a preset, and the engine refuses its download (`licence_not_accepted`) until the person ticks the box in the window.

The runtime is optional by design. `backend/requirements.txt` is only what the engine needs to start. `./formdepth install-ml` adds the ONNX tier, and `--torch` adds PyTorch. A desktop release carries the ONNX tier (`install-desktop` installs it, and the frozen `--selfcheck` fails without it) but never PyTorch: the freeze excludes `torch`, `torchvision` and `scipy` by name and packs the whole standard library and the engine's packages through `backend/freeze_hooks/hook-app.py`, so a PyTorch added later finds what it imports. An installed app puts PyTorch into a runtime folder named for its Python version in the data folder, built with a Python of the engine's own version that must be on the person's computer.

## The contract

1. A new model is a new catalogue entry with every file's path, byte count and SHA-256 read from the Hub at one revision. A new revision is a new entry, never an edit of the hash alone.
2. Every model gets a `NOTICE.md` row before it is added: where it comes from, its licence and its group.
3. Never commit, bundle or freeze model weights.
4. Download and every run call `licences.require` before any work. An agent may name a your-choice model but never accepts its licence or starts its download.
5. Import numpy, OpenCV, ONNX Runtime and PyTorch inside functions, never at a module's top.
6. Messages about a missing runtime go through `runtime.how()`, which knows a checkout from an installed app.
7. A new torch-tier package goes in `requirements-torch.txt` only; a new package in `requirements.txt` or `requirements-ml.txt` is packed by the freeze hook with no edit.
8. Never install a model package whose dependencies bring GPL or LGPL code (the `depth_anything_3` package brings `evo`, `easydict` is LGPL-3.0); answer small imports with a shim in a shims folder instead.

## Gotchas

- The runtime report never imports PyTorch while it is being installed (backend log, v0.8.0).
- CPU-only PyTorch takes two packages from PyTorch's index; the install opens no console window on Windows.
- ONNX Runtime is pinned at a version Intel Macs can install (`requirements-ml.txt`).
- The engine's Python is the one the build machine puts first as `python3` (the registry's `toolchain.python`); keep it at a version people are likely to have, since the PyTorch runtime must match it.

## Related

[[Depth-and-Develop]] · [[Masks-and-Video]] · [[Manual-Home-and-Models]] · [[Troubleshooting]]
