# Engine and Commands

The engine is a FastAPI application in `backend/app/` that binds 127.0.0.1 only and owns every project, job and setting. Everything the window, the command line and agents can do is a command in one registry. This page covers the registry, the document, the guard, the routers and the live channel.

## Layout

| Path | What lives there |
| --- | --- |
| `backend/app/main.py` | the app, its lifespan, and `ROUTERS`: the one list of routers and their prefixes |
| `backend/app/cmd/registry.py` | `Command`, `Param`, the `command` decorator, `load_modules`, `resolve`, `catalogue` |
| `backend/app/cmd/runner.py` | runs a command against the document, under its lock unless the command is `unlocked` |
| `backend/app/cmd/commands/` | one module per area: `depth.py`, `masks.py`, `video.py`, `geometry.py`, `normals.py`, `export.py`, `models.py`, `runtime.py`, `project.py`, `bridges.py`, `blender.py`, `formsculpt.py`, `formvis.py`, and the template's `notes.py` |
| `backend/app/cmd/adjust_params.py`, `backend/app/cmd/mask_params.py` | shared parameters (Adjust settings; `mask`, `mask_mode`, `fit`) |
| `backend/app/doc/document.py`, `backend/app/doc/events.py` | the undo document: a revision, the history kept beside the notes, events |
| `backend/app/project/store.py` | the project: items, results, masks, paths re-rooted under the project folder on load |
| `backend/app/core/config.py` | names, ports, the data folder, Android and desktop detection |
| `backend/app/core/guard.py` | loopback only, the window key, agent-tab tokens |
| `backend/app/core/runtime.py` | switches, the log file, the one-engine lock, `engine.port` |
| `backend/app/core/discovery.py` | publishes an engine.json file in the data folder while running, so FormVFX and other Form apps find the engine |
| `backend/app/core/form_secrets.py` | the family's shared key store (never edited here) |
| `backend/app/routers/` | `system`, `live`, `commands`, `doc`, `project`, `masks`, `integrations`, `docs`, `terminal`, `agents`, `chat`, `providers`, `infer`, `mcp` |
| `backend/app/services/` | consent, keys, providers, the terminal, the agent programs and finder, chat, the agent feed |

## How it works

A command is a function decorated with `command(name, title, summary, params=..., read_only=..., window_only=..., unlocked=..., asks=..., destructive=..., idempotent=..., open_world=...)`. `load_modules` imports every module in `backend/app/cmd/commands/`, so a new file is enough to add commands. `catalogue()` is the list the window's Commands menu, the MCP tools, the command line and the skill reference are made from.

The runner takes the document's lock, runs the command, and on an exception leaves the document as it was. `unlocked` commands (the mask commands) run without the lock and guard their own state. Long work is handed to a worker and the command returns at once; progress arrives as live events.

The guard admits loopback callers only. Any route that changes something needs the window key. Agent tabs get a token of their own; outside agents get a key that reaches `/mcp` and nothing else. Every change an outside agent asks for goes through `backend/app/services/consent.py`, which puts a question in the window (90 seconds, at most four at once).

## The contract

1. Declare each command once, with a title, one sentence, whether it only reads, and `asks=True` for a write an agent must have allowed every time (downloads and sends to other apps).
2. After adding or changing a command, run `./formdepth agents sync` and commit what it writes (the manifest, the command reference, the mirrors). CI runs `./formdepth agents check`.
3. Refusals start with their code (`licence_not_accepted`, `model_not_installed`, `runtime_missing`, `flat_map`, `input_too_large`, `range_too_long`, `ffmpeg_missing`, `formvfx_not_running`, `not_on_android`) so agents can act on them.
4. `model.accept_licence` and `model.withdraw_licence` stay `window_only`.
5. Never run long work inside a command: it holds the lock. Use the job worker or a thread and send events.
6. New routers go in `ROUTERS` in `backend/app/main.py`, nowhere else.
7. Write recorded files inside the item's own folder, so a moved data folder keeps working.

## Gotchas

- Model packages (numpy, OpenCV, ONNX Runtime, PyTorch) are imported inside functions, never at a module's top, so the self-check and CI run without them.
- The notes commands (`note.add`, `note.remove`, `note.clear`) are the template's and remain only to exercise undo; they are not what the app is for.
- The engine port file is removed by the lifespan in `backend/app/core/runtime.py`, not after the server returns (backend log, v0.2.0).
- A port clash ends in a sentence and exit 1 from the launchers, never a 502 from the window's proxy (setup log, v0.7.0).

## Related

[[Architecture]] · [[Models-and-Runtime]] · [[Depth-and-Develop]] · [[Agents-and-MCP]]
