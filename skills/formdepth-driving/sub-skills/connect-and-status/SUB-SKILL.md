---
name: connect-and-status
description: Connects an agent program to FormDepth's MCP server, makes the first calls and explains when a change waits for the person. Use when registering the formdepth server, when a call is refused or waits, and to read status, the command list and the document.
---

# Connect and status

## Registering the server

The server is the launcher's `mcp` command: `[checkout]/formdepth mcp` on stdio (`formdepth.bat mcp` on Windows). The checkout already carries the registration for agent programs started inside it: `.mcp.json`, `.codex/config.toml` and `.cursor/mcp.json` name the server `formdepth`. To register it for an agent program everywhere, the person runs `./formdepth agents install` (with `--dry-run` first to see what would change); it writes the same entry into each program's own settings.

`./formdepth mcp` is a bridge to the running engine when one answers on this computer, so the window shows every change; when none answers it works alone on the same data folder (headless). `--connect HOST:PORT` (or `auto`) insists on a running engine and never falls back; `--headless` never looks for one; `--settings-dir ''` gives a throwaway data folder for a trial. A program started from a tab of the window's agent dock is already connected over HTTP; see `sub-skills/agent-dock/SUB-SKILL.md`.

## The first calls

1. `formdepth_status`: `app`, `version`, `revision`, `notes` (the count), `commands`, `data_folder`, `engine` (`running` when the window's engine answers, `headless` when this server works alone), `outside_agents`, the person's standing choice: `ask`, `allowed` or `blocked`, `asks_every_time`, the tools the person is asked about on every call whatever that choice, `project`, the counts of pictures, videos, depth results and masks, and `ready`: `onnx`, `torch` and `ffmpeg` (true when each is there) with `models_installed` and `models_runnable`. Say before you start which of your steps will be asked every time. On a fresh install `models_installed` is empty: offer `dav2-small` (99 MB, runs on what every FormDepth carries); a model in `models_installed` but not `models_runnable` waits for PyTorch (`sub-skills/depth-and-models/SUB-SKILL.md`), and video waits for `ffmpeg`.
2. `formdepth_list_commands`: every command with its name, title, summary, parameters, read-only flag, whether it asks every time, and its `formdepth_` tool. This is the catalogue the window's palette shows.
3. `formdepth_get_doc`: `{notes: [{id, text}], revision}`. The revision rises by one with every change, undo and redo included, whoever made it.

## When a change waits

Reading never waits. A change (any command that is not read-only, undo and redo) from an outside agent is gated by the person:

| `outside_agents` | `engine` | What happens to a change |
| --- | --- | --- |
| `ask` | `running` | The window asks the person; the call waits up to two minutes for the answer. |
| `allowed`, or this program allowed before | either | It runs at once. |
| `blocked` | either | Refused: nothing was changed. |
| `ask` | `headless` | Refused: the app is not open, so nobody can allow it. Ask the person to start FormDepth, then try again. |

A refusal says which of these it was. When the person declines, do not send the same change again another way; say what you wanted to do and let them choose.

## Results and errors

- A command's result is `{ok, command, result, revision}`; undo and redo answer `{revision, labels, label}` with the titles of the steps taken back or put back.
- A bad call is refused with one plain sentence: a missing or mistyped parameter, a note id that does not exist, empty or too long text, an unknown tool. Fix the call; do not repeat it unchanged.
- A tool the server does not list does not exist. Use `formdepth_execute` with a name from `formdepth_list_commands`, never a guessed tool name.
