# Agents and MCP

FormDepth's MCP server exposes the engine's whole command catalogue as tools, plus eight fixed tools, the docs and skill packs as resources, and three prompts. The window's agent dock runs agent programs beside the window, each with its own key. Every change an outside agent asks for waits for the person in the window.

## Layout

| Path | What lives there |
| --- | --- |
| `backend/app/automation/mcp.py` | the MCP protocol server: tools, resources, prompts, instructions |
| `backend/app/automation/forms.py` | MCP tools made from the registry (`formdepth_` plus the command name with dots as underscores), with read-only, destructive and open-world hints |
| `backend/app/automation/stdio.py` | MCP on stdio: a bridge to the running engine, or headless when none runs |
| `backend/app/routers/mcp.py` | MCP over HTTP at `/mcp`, with an agent key |
| `backend/app/automation/views.py` | `formdepth_view`: a picture, depth map, normal map, mask or overlay as an image |
| `backend/app/automation/granted.py` | the agent folder that path arguments are limited to |
| `backend/app/automation/resources.py`, `backend/app/automation/prompts.py` | the resources (addresses starting formdepth://) and the three prompts |
| `backend/app/automation/cli.py` | the JSON command line (`./formdepth cli`) |
| `backend/app/services/consent.py`, `backend/app/routers/agents.py` | the questions in the window; the outside-agent routes |
| `backend/app/services/agent_programs.py`, `backend/app/services/agent_lookup.py`, `backend/app/services/terminal.py` | the dock's programs, the family's program finder, terminal tabs |
| `backend/app/services/providers.py`, `backend/app/routers/providers.py` | language model providers and the Assistant (`POST /api/assistant`) |
| `setup/agents.py`, `setup/agent_launch.py` | `./formdepth agents` and the launchers for each program |
| `skills/` | `formdepth-harness`, `formdepth-driving`, `formdepth-blender` |
| `.mcp.json`, `.codex/config.toml`, `.cursor/mcp.json`, `.agents/mcp_config.json` | the checkout's server entries |

## The tools

| Tool | What it does |
| --- | --- |
| `formdepth_status` | first call: what is ready for a first run, what will be asked, what the project holds |
| `formdepth_list_commands`, `formdepth_execute` | the catalogue, and running a command by name (asked with Deny and Allow once only) |
| `formdepth_project_list`, `formdepth_get_doc` | the project's items and results; the undo document |
| `formdepth_undo`, `formdepth_redo` | undo and redo |
| `formdepth_view` | an image of a picture, map, normal map, mask or mask overlay |
| `formdepth_folders` | the agent folder (agent-output in the data folder) |
| `formdepth_<command>` | one per catalogue command, for example `formdepth_depth_run`, `formdepth_mask_make`, `formdepth_bridge_send_blender` |

Resources: the manual, the changelog and the skill packs. Prompts: Picture to Blender, Mask the subject, Check a depth map (in Claude Code, `/mcp__formdepth__picture_to_blender` and the like).

## Transports

| Transport | How |
| --- | --- |
| stdio | `./formdepth run mcp` (`setup/mcp`; `mcp` alone works too), or `formdepth-engine run mcp` from an installed app; bridges to a running engine, or runs headless. `run mcp --check` prints one line with the version and the number of tools |
| HTTP | `/mcp` on the engine at 127.0.0.1:8294, with an agent key |

## Connecting each program

| Program | Checkout | Anywhere on this computer |
| --- | --- | --- |
| Claude Code | `.mcp.json`; `./formdepth claude` | `./formdepth agents install` |
| Codex | `.codex/config.toml`; `./formdepth codex` | `./formdepth agents install` |
| Cursor | `.cursor/mcp.json`; `./formdepth cursor` | `./formdepth agents install` |
| Antigravity | `.agents/mcp_config.json`; `./formdepth antigravity` | `./formdepth agents install` |
| Grok Build | `.mcp.json`; `./formdepth grok` | a dock tab |
| OpenCode | a dock tab | `./formdepth agents install` (from v0.10.0) |
| Ollama | a dock tab; runs a local model, needs no key | not applicable |

`./formdepth agents install --dry-run` shows what it would change; `agents status` says what each program has been given. `./formdepth <program> --print-config` prints the entry.

## The dock

`frontend/src/dock/` is the family's shared dock: a terminal, Chat (Claude Code in stream mode), Claude Code, Codex, OpenCode, Grok Build, Cursor, Antigravity, Ollama and, once turned on, the Assistant. Each program tab gets a key of its own. A missing program gets an Install button that runs the maker's own install command in a tab. On Android the dock has the Assistant, Ollama by address and a Termux tab ([[Android]]).

## The contract

1. Tools come from the registry; never write a tool by hand that duplicates a command.
2. After any command change, `./formdepth agents sync` and commit the manifest, the command reference and the mirrors. `./formdepth agents check` (in CI) holds the packs to the skill format gates.
3. Never edit `.claude/skills`, `.agents/skills` or `agents/manifest.json` by hand.
4. Downloads and sends are `asks=True`; licence acceptance is `window_only`.
5. Path arguments from outside agents stay inside the agent folder, each export into a new or empty folder.
6. Agents get their own key, which reaches `/mcp` and nothing else; the window key stays in the window.

## Related

[[Engine-and-Commands]] · [[Manual-Assistant-and-Agents]] · [[Development-Workflow]]
