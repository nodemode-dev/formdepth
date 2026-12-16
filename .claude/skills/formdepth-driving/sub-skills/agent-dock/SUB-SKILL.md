---
name: agent-dock
description: Explains working from a tab of FormDepth's agent dock, where an agent program runs inside the window beside the person. Use when an agent was started from the dock, when its changes should appear in the open window, or when a tab's calls are refused.
---

# The agent dock

The agent dock is a panel of the FormDepth window with a terminal tab and one tab per agent program the computer has. A program started there is already connected to this window's engine: FormDepth gives the tab an MCP server named `formdepth_tab` over HTTP at the engine's `/mcp` address, with a token made for that tab.

## What a tab is

- Live, not headless. Every change lands in the document the window shows, and the person sees it as it lands. There is nothing to register and nothing to start.
- The same tools as any other client, all `formdepth_*`: the eight fixed tools and one per command. Start with `formdepth_status`, then `formdepth_project_list`. Downloads and sends to other apps are asked in the window even from a dock tab.
- Trusted as the person's own tab: a change runs without a question, unless the person has blocked agents, which refuses it and says so.
- The tab's token opens the MCP route and nothing else. Any other route of the engine refuses it; do not try other routes, report the refusal.
- The token ends when the tab closes; a new tab gets a new one.

## Working beside a person

1. Say what you are about to change before a step that removes notes; the person is looking at the same list.
2. One command per step while the person follows along, so each undo step is one of yours. `formdepth_undo` takes back theirs and yours alike: undo only what you made.
3. When the person is editing in the window at the same time, read `formdepth_get_doc` again before acting on an id.

## The programs, and Android

- On a computer the dock offers Claude Code, Codex, OpenCode, Grok Build, Cursor, Antigravity and Ollama, each connected as above (an OpenCode tab reads the `formdepth_tab` entry from a private config file; an Ollama tab runs a local model and has no MCP connection), plus the Assistant tab.
- The Assistant tab is FormDepth's own: when the person has turned it on in Preferences, Providers, the provider they chose there answers through FormDepth's commands. It is not an MCP client you drive.
- In FormDepth for Android there are no terminal or program tabs: the dock has the Assistant, Ollama by its address, and Claude Code, Codex, OpenCode and Grok Build only when Termux has them. Depth maps with `dav2-small` and picture masks with `sam21-tiny` or `sam21-base-plus` work there (the window must be open, since the model runs in it); the PyTorch models, video and sends to other apps refuse with `not_on_android:`. Say so to the person rather than retrying, and suggest FormDepth on a computer for them.

## When something is missing

- A program that is not installed shows how to install it in its tab. FormDepth does not install it; the person does.
- The terminal tab is a shell in the app's checkout when it runs from source, and in the home folder in the desktop app (`FORMDEPTH_TERMINAL_DIR` moves it). Commands typed there are the person's, not yours to run.
