---
name: formdepth-driving
description: "Operates a running FormDepth through its MCP server (./formdepth mcp, or the engine's /mcp route from a dock tab) or its command line to download depth models, add pictures and videos, make depth maps with Depth Anything 3, V2 and Video Depth Anything, cut masks with SAM 2.1, develop and export them, write meshes and point clouds with MoGe-2's camera and normals, send them to Blender, FormSculpt, FormVis or FormVFX, and run any command by name. Use when asked to make a depth map or depth video, mask or cut out an object, follow a mask through a video, list or download FormDepth's models, add pictures or videos, export 16-bit PNG, float TIFF, EXR or MP4 depth, export GLB, PLY or OBJ, make a normal map, link with Blender, FormSculpt, FormVis or FormVFX, run a FormDepth command, register the formdepth MCP server, or work from a dock tab. Covers the first call, the tools, approval, licences, results and refusals. Not for changing FormDepth's source code, installing or building it (formdepth-harness)."
license: Apache-2.0
metadata:
  product: FormDepth
  pack-version: "0.6.0"
  audience: operating agent
---

# Driving FormDepth

FormDepth makes depth maps from pictures and videos on the person's computer, with models downloaded from their publishers, and turns them into developed maps, depth video, meshes and point clouds. Its engine keeps a project of pictures, videos and their maps, a catalogue of models, and the template's list of notes. The window, the command line and every agent work through the same command catalogue, so what an agent does through MCP the person sees in the window at once. This pack gives the order of operations and the traps; tool names and arguments come from the live server.

## Route first

| Task | Load |
| --- | --- |
| Registering the server, the first call, the person's approval, results and refusals | `sub-skills/connect-and-status/SUB-SKILL.md` |
| Models, licences, pictures, depth runs, exports, the depth command line and their refusals | `sub-skills/depth-and-models/SUB-SKILL.md` |
| Developing with tone and colour maps, video depth and export, meshes and point clouds, FormVFX both ways | `sub-skills/video-3d-and-formvfx/SUB-SKILL.md` |
| SAM 2.1 masks on pictures and video frames, following a mask through a video, subject or background exports, mattes for FormVFX | `sub-skills/masks/SUB-SKILL.md` |
| MoGe-2, a result's camera, normal maps, textured meshes with normals and the camera, Blender, FormSculpt's GoF and FormVis layers | `sub-skills/geometry-and-bridges/SUB-SKILL.md` |
| Adding, removing and clearing notes, running a command by name, undo and redo | `sub-skills/notes-and-commands/SUB-SKILL.md` |
| Working from a tab of the agent dock, beside a person in the open window | `sub-skills/agent-dock/SUB-SKILL.md` |

## Core loop

0. `formdepth_status` first: the version, the document's revision and note count, whether the window's engine is running, and the person's standing choice for outside agents (ask, allowed or blocked). Plan only what it allows.
1. Discover: `formdepth_list_commands` (with an optional `filter`), or `scripts/list_tools.py` for every tool with its arguments. Never invent a tool or an argument; `references/command-catalogue.md` is the catalogue as `agents sync` last wrote it, and the live list wins.
2. Read: `formdepth_get_doc` gives `{notes: [{id, text}], revision}`.
3. Act with the command's own tool (`cmd_note_add`, `cmd_note_remove`, `cmd_note_clear`: the id with `.` and `-` turned into `_`), or with `formdepth_execute` and `{command, params}` for any command.
4. Check every result: a refusal comes back as an error with one sentence. Read it before the next step; a declined change is not retried.
5. Verify by reading the document again; take back a mistake with `formdepth_undo`.

## The tools

| Tool | What it does |
| --- | --- |
| `formdepth_status` | What this FormDepth is and the state it is in. Read only; call it first. |
| `formdepth_list_commands` | The command catalogue: name, title, summary, typed parameters, read-only flag and the `cmd_` tool. Read only. |
| `formdepth_get_doc` | The notes and the revision. Read only. |
| `formdepth_execute` | Runs any command by name: `{command: "note.add", params: {text: "..."}}`. |
| `formdepth_undo`, `formdepth_redo` | Take back or put back changes, one step per command; optional `steps`. |
| `cmd_note_add`, `cmd_note_remove`, `cmd_note_clear` | One tool per command, its parameters as the schema: `{text}`, `{id}`, nothing. |

## Traps

- A change from outside the window waits until the person allows it there. Reading never waits.
- Ids are the engine's (`n1`, `n2`): read them from `formdepth_get_doc`, never count positions.
- `note.clear` removes every note in one step; say so before you send it. One `formdepth_undo` brings them all back.
- Undo is shared: it takes back the person's last change as readily as yours. It covers the notes only; downloads, depth runs, masks and project changes are not undone.
- A your-choice model's licence is the person's to accept, in the window. Never try `model.accept_licence`, and never present a your-choice model as the default.

## Scripts and reference

`scripts/list_tools.py` starts the server and prints each tool with a read or write tag and its arguments (exit 2 when the launcher is not found). `references/command-catalogue.md` is written from the catalogue by `./formdepth agents sync`; never edit it by hand.
