# Architecture

FormDepth is three processes at most: a Python engine that owns all state and work, a window that renders the engine's state and dispatches commands, and a shell (Tauri on the desktop, Kotlin with Chaquopy on Android) that starts the engine and shows the window. Agents reach the same engine over MCP. Nothing is decided in the window that the engine does not also enforce.

## The parts

| Part | Source | Responsibility |
| --- | --- | --- |
| Engine | `backend/app/` | FastAPI on 127.0.0.1:8294: the project, the command registry, models, depth, masks, video, geometry, bridges, agents, providers |
| Engine entry | `backend/formdepth_engine.py` | `--selfcheck`, `mcp` (stdio) and the command line; the frozen engine's entry |
| Android entry | `backend/formdepth_android.py` | starts the engine on a free loopback port inside the Android app |
| Window | `frontend/src/` | vanilla TypeScript and Vite: Home, the Depth, Library, Video and 3D modules, Preferences, the menu bar, the agent dock |
| Agent dock | `frontend/src/dock/` | the family's shared dock, copied unchanged and checked against its `MANIFEST.json`; reached through `frontend/src/dock-adapter.ts` |
| Desktop shell | `src-tauri/` | Tauri 2: starts the frozen engine, the titlebar and macOS menu bar, window state, interface size |
| Android shell | `android/` | the WebView, the Termux bridge, engine discovery for other Form apps, the Keystore-wrapped key |
| Vendored network code | `backend/vendor/` | Depth Anything 3 and V2, SAM 2, Video Depth Anything, MoGe-2, unchanged with their licences |
| Blender add-on | `integrations/blender/formdepth_link/` | the FormDepth Link extension, served zipped by the engine |
| Skill packs | `skills/` | `formdepth-harness` (changing the code), `formdepth-driving` (using the app), `formdepth-blender` (hand-offs); mirrored into `.claude/skills` and `.agents/skills` |
| Agent manifest | `agents/manifest.json` | written by `./formdepth agents sync`, never by hand |
| Registry entry | `apps/formdepth.json`, `apps/products-row.json` | the proposed formcompiler entry and portal row |
| Scripts | `setup/` | everything behind `./formdepth` |
| Docs | `docs/` | `MANUAL.md` (shown in the window), `RELEASE.md`, `NEW_APP.md`, README images |

## Top-level folders

| Folder | What it is |
| --- | --- |
| `backend/` | engine, its requirements (`requirements.txt`, `requirements-ml.txt`, `requirements-torch.txt`, `requirements_android.txt`), tests, freeze hooks |
| `frontend/` | the window |
| `src-tauri/` | the desktop shell |
| `android/` | the Android shell |
| `integrations/` | the Blender add-on |
| `skills/`, `agents/` | the agent kit |
| `apps/` | registry entry and portal row |
| `setup/` | install, boot, build, freeze, doctor, agent launchers |
| `docs/` | the manual and release notes |
| `assets/` | app icons |

## How an action flows

1. The person clicks Make depth (or an agent calls `formdepth_depth_run`, or `./formdepth cli depth run` runs).
2. The window posts the command to the engine with its window key. Every route that changes something checks that key in `backend/app/core/guard.py`; an agent's key reaches only `/mcp`.
3. The registry (`backend/app/cmd/registry.py`) finds the command, checks its parameters and, for an outside agent, asks the person through `backend/app/services/consent.py`.
4. The command answers at once. Long work goes to a worker: depth to the one job worker in `backend/app/depth/jobs.py`, a download to a thread per model, a mask follow to its own worker.
5. Live events (`model`, `depth`, `mask`, `project`, `bridge`) go out on the live channel (`backend/app/routers/live.py`); the window patches only what changed.
6. Results are written into the item's folder in the project and recorded in the project's project.json with paths relative to it.

## Contract

- The engine owns all state and binds 127.0.0.1 only. The window never keeps a second copy of the project.
- A feature is a module that registers itself: a command in `backend/app/cmd/commands/`, a router listed in `backend/app/main.py`, a module through `frontend/src/ui/modules.ts`.
- Every command is declared once, in the engine's registry. The MCP tools, the command line, the Commands menu and the driving pack's reference all come from it.
- Long work never runs inside a command, because a command holds the document's lock.

## Related

[[Engine-and-Commands]] · [[Window]] · [[Desktop-Shell]] · [[Android]] · [[Agents-and-MCP]]
