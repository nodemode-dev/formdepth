# The Assistant and Agents

Claude Code, Codex, OpenCode, Grok Build, Cursor and Antigravity can do everything the window does, through FormDepth's MCP server, and you stay in charge in the window. Ollama runs a model on your own computer in a dock tab. The Assistant is FormDepth's own chat with a language model you choose. This page is for the person using FormDepth; [[Agents-and-MCP]] is the developer side.

## The agent dock

Window, Agent Dock (Ctrl+J, Cmd+J on a Mac), the dock button in the top bar, or Preferences, Agents opens the dock at the bottom or the right of the window.

| Tab or button | What it is |
| --- | --- |
| Terminal | a shell in a dock tab (Window, New Terminal Tab opens another) |
| Claude Code, Codex, OpenCode, Grok Build, Cursor, Antigravity | each starts that program in a tab, connected to FormDepth with a key of its own |
| Ollama | runs the model chosen for Ollama; it needs no key |
| Chat | Claude Code in a chat view |
| Assistant | appears once you turn the Assistant on (below) |

A program that is not on this computer gets an **Install** button (and Window, Install Claude Code, Codex, OpenCode, Grok Build, Cursor, Antigravity or Ollama). One click runs the maker's own install command in a dock tab, with the command shown, and opens the program when it is done.

## The Assistant

1. Open Preferences, Providers (also File, Providers... or, on a Mac, FormDepth, Providers...).
2. Choose a provider: OpenCode, OpenCode Go, Anthropic, OpenAI, xAI, Google, OpenRouter, Ollama, LM Studio, or **Add Your Own Provider** (a name, an OpenAI-compatible address, a model and a key).
3. **Load Models** fills the model list from the provider, or type the model.
4. **Save Key** keeps the key in the system keychain, or encrypted in a file only you can read where there is none. It is never shown again, only its last four characters.
5. Turn the Assistant on. The dock gains an Assistant tab (also Window, Assistant). Ask in plain words; the model works through FormDepth's own commands.

The Assistant is off until you turn it on, and it talks only to the provider you chose.

## Outside agents

| Where the agent runs | How it starts | Connected by |
| --- | --- | --- |
| A dock tab | the dock's program buttons | the window, with a key for that tab |
| A terminal in a checkout | `./formdepth claude`, `codex`, `cursor`, `antigravity` or `grok` | `./formdepth mcp`, named in the checkout's agent config files |
| Anywhere on this computer | the program as usual | `./formdepth agents install` registers FormDepth for Claude Code, Codex, Cursor, Antigravity and OpenCode |

## What an agent may do without you

| It wants to | You see |
| --- | --- |
| read the project, look at a picture, map or mask, read the manual | nothing: reading never asks |
| make depth, a mask, an export or a mesh, add or remove items | a box in the middle of the window with every argument of the call: **Deny**, **Allow once** or **Always allow** (that tool only, for every outside agent, until you choose Ask me each time) |
| run a command by name | the same box, with Deny and Allow once only |
| download a model, or send to Blender, FormSculpt, FormVis or FormVFX | the same box every time, Deny and Allow once only, even after Always allow |

A question waits 90 seconds, and at most four wait at once. A dock tab acts without the box for ordinary changes, since you started it beside the window, but downloads and sends still ask. **Outside agents**, in the dock's menu, holds the standing choice: Ask me each time, Allow every outside agent, or Block every agent (which refuses every agent at once, the dock's own tabs and Chat included). It also lists the tools you always allowed by name, each with **Ask again**. When the window is closed, an outside agent can read, but nothing it asks to change goes through.

An outside agent reads and writes files only in the agent folder (agent-output in FormDepth's data folder), each export into a new or empty folder there. To work on a picture of yours, add it from the window first. The Blender add-on and the command line count as outside agents while FormDepth runs.

## The Commands menu

On Linux, Windows, Android and in a browser, the Commands menu lists every command in the engine's catalogue by title, in groups (Depth, Masks, Models and so on), the same commands agents see. A command that needs values ends in "..." and asks for them in a form. On macOS this menu is not shown; use Search Commands (Cmd+K).

## Related

[[User-Manual]] · [[Manual-Settings-and-Keys]] · [[Agents-and-MCP]]
