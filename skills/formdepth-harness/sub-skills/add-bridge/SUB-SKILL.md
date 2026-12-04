---
name: add-bridge
description: Adds or changes a hand-off from FormDepth to another app (Blender, FormSculpt, FormVis, FormVFX) and the add-ons FormDepth ships for those apps under integrations/. Use when touching app/bridges/, the bridge.* commands, app/geometry/build.py, the Blender extension or its zip route.
---

# Add a bridge

Read `sub-skills/laws-and-logs/SUB-SKILL.md` first.

## The rule every bridge keeps

Bridges write files and the other app pulls, or FormDepth asks the other app through that app's own published route; no bridge reaches into another app's process or edits another app's files. FormDepth never answers another app's consent question for the person.

| Bridge | Module | How it hands over |
| --- | --- | --- |
| Blender | `app/bridges/blender.py` | `handoff/blender/[item]_[result]_[what]/` in FormDepth's data folder plus `latest.json`; the FormDepth Link add-on (`integrations/blender/formdepth_link/`) reads them through `bridge.blender_latest` |
| FormSculpt | `app/bridges/formsculpt.py` | `formdepth_[stem]` files and entries in FormSculpt's GoF folder and `gof.json`, its format used read-only; never FormSculpt's own entries |
| FormVis | `app/bridges/formvis.py` | `handoff/formvis/`, then FormVis's MCP `open_file` when it runs and allows outside agents |
| FormVFX | `app/bridges/formvfx.py` | FormVFX's JSON-RPC `file.import` |

## Steps

1. Geometry for any bridge comes from `app/geometry/build.py` (`Options` and `make`), never built again inline, so a mesh in Blender, in GoF and in an export file are the same.
2. Write through a `.part` file and `os.replace`, folders included, so a reader never sees half a send.
3. Find the other app as it finds itself: its environment variable first, then its running service, then its default folder. Say in the status command which one was used.
4. A call that waits on a person runs on a thread and reports through `events.publish({"type": "bridge", "app": ...})`; the window's sections listen only to their own `app`.
5. Add a read-only `bridge.[app]_status` and a writing `bridge.send_[app]` declared `asks=True`, so an agent's send is asked of the person every time (`sub-skills/add-command/SUB-SKILL.md`), then the window's section and the driving pack's `geometry-and-bridges` sub-skill.
6. An add-on for another app lives in `integrations/[app]/` with its own README, is served as a zip by a route in `app/routers/integrations.py`, and is added to both freeze scripts.

## Checking

Check against the other app's real service where it can run (FormSculpt's and FormVis's Python engines run without their windows; a stand-in may play the window), and against Blender with the `bpy` module headless. Say in the commit which parts were real and which were stand-ins.
