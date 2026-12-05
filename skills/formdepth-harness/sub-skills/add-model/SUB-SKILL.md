---
name: add-model
description: Adds or updates a model in FormDepth's catalogue, or adds a runner for a new model family, with the pin, the licence group, the NOTICE row and the checks. Use when asked to add a depth or segmentation model, move a model to a new Hugging Face revision, vendor a publisher's network code, or wire a new runtime into backend/app/depth/.
---

# Adding a model

A model is data in `backend/app/models/catalogue.py` and, when its family is new, a runner in `backend/app/depth/`. Load `sub-skills/laws-and-logs/SUB-SKILL.md` first.

## 1. Pin it

From the publisher's own Hugging Face repository (never a mirror or a re-upload):

- `GET https://huggingface.co/api/models/[repo]` gives `sha` (the revision) and `cardData.license`.
- `GET https://huggingface.co/api/models/[repo]/revision/[sha]` lists the files with their sizes.
- Download each file the runner needs at `/resolve/[sha]/[path]` and take its SHA-256 yourself; never copy a hash from a page.

A new revision of a known model is a new entry or a new revision in the entry together with every hash, in one commit.

## 2. Decide the group from the licence the repository declares at that revision

| Declared | Group |
| --- | --- |
| `apache-2.0`, `mit` | free |
| anything else: `cc-by-nc-4.0`, OpenRAIL, research-only, the Apple sample code licence, Meta's SAM licence | choice |

When the publisher's other pages disagree with the repository, the repository's declaration at the pinned revision decides, and the entry's `note` and its `NOTICE.md` row say what the other page claims. A licence not in `LICENCES` gets a name and a link there first.

## 3. Write the entry, the NOTICE row and the runner

- The `Model` entry: id (lowercase, `-`), title, family, runner, repo, revision, files, licence key, one sentence of summary in the person's words, `input_size`, `metric`, `task` (`depth`, the default, or `mask`), and `extra` for what the runner needs (`video: True` marks a depth model that reads whole videos, which picture runs refuse by name). `service.check(model_id, task=...)` refuses a model of the other task, so a mask model never reaches `depth.run` and the reverse.
- An export repository with no licence of its own (an ONNX conversion) takes the licence of the weights it converts, said in the entry's `note` and its NOTICE row, as the V2 Small and SAM 2.1 exports do.
- `NOTICE.md`, Model weights table: model, source at the short revision, licence, group. In the same commit.
- A new family needs a runner class with `__init__(model)` that loads from `store.path(model, ...)` and `infer(picture, input_size) -> DepthResult` that returns the picture's size and a `kind` (`disparity`, `depth` or `metres`). Register it in `service._runner`, and its runtime in `runtime.RUNNERS`.
- Network code from the publisher goes in `backend/vendor/[package]/` unchanged with its licence file, and a `NOTICE.md` row in Vendored model code; compare every copied file byte for byte with the source. Only Apache-2.0, MIT or BSD code; check every import it brings and never install a package that pulls GPL or LGPL code. Code that imports a top-level module by a generic name (`utils`) keeps its repository layout in its own folder (`vendor/video_depth_anything_repo/`) that the runner puts on the path only when it loads. A small import FormDepth must answer instead of installing (Video Depth Anything's `easydict`) is FormDepth's own file outside `vendor/` (`app/video/shims/`), added to both freeze scripts. A change FormDepth needs goes in the runner, never in a vendored file.
- A model that is not a depth model (SAM 2.1) gets its own package (`backend/app/masks/`) and commands; it still uses the catalogue, the store, downloads, licences and `runtime.RUNNERS`.
- New packages go in `requirements-ml.txt` or `requirements-torch.txt` with their licence on the line, and in `NOTICE.md`. Import them inside functions. An ONNX-tier package ships in every release (the freeze hook `backend/freeze_hooks/hook-app.py` packs it whole); a torch-tier one never does, and an installed app gets it from `runtime.install`, so check a new torch-tier model in a frozen engine with a runtime folder, not only in the venv: a standard module or a bundled package's submodule it needs and the engine does not is the usual failure, and the hook already covers both.

## 4. Prove it

1. `./formdepth cli run model.get id=[id]` shows the entry.
2. A free model: `./formdepth cli run model.download id=[id]` on a throwaway `--settings-dir` downloads and verifies. A choice model: `model.download` answers `licence_not_accepted`; accept it in the window, then download.
3. `./formdepth cli depth run [picture] --model [id] --formats png16,tiff32,exr` writes files whose 16-bit PNG spans 0 to 65535 and whose TIFF spans 0 to 1; near must be white for every model.
4. `./formdepth agents sync`, then `./formdepth agents check`.
5. A `backend/HASHOUT_LOG.md` entry saying what was pinned, how the group was decided and what the run gave.
