# FormDepth · rules for Codex, Cursor and other agents

Read `CLAUDE.md` first; its laws apply to every agent, whichever program it runs in.

## Changing FormDepth's code

- Hand-made single-region edits only, after reading the file; no scripted or applied edits. New files are written whole.
- The engine in `backend/` owns all state and commands; the window in `frontend/` renders and dispatches.
- A new command goes into the engine's registry once; then run `./formdepth agents sync` and commit what it writes. `./formdepth agents check` must pass.
- Write from functional specs only; never copy or name another vendor's product.
- License every dependency before adding it and record it in `NOTICE.md`.
- Log why in the `HASHOUT_LOG.md` beside the code, in the same commit.

## Using the running app

`./formdepth mcp` is the MCP server on stdio; `.mcp.json`, `.codex/config.toml`, `.cursor/mcp.json` and `.agents/mcp_config.json` already name it for Claude Code, Codex, Cursor and Antigravity (Grok Build reads the same `.mcp.json` as Claude Code; `./formdepth agents install opencode` registers it for OpenCode), and `.cursor/rules/formdepth.mdc` points Cursor here. `./formdepth claude`, `codex`, `cursor`, `antigravity` or `grok` starts that program in the current folder with the server attached (a first message may follow `--`, or come in `FORMDEPTH_MESSAGE` or in a file named by `FORMDEPTH_MESSAGE_FILE`, which no command interpreter reads, so on Windows the words arrive exactly as written), and `./formdepth agents status` says, per program, whether it is found and where FormDepth's server and skills are installed for it. The `formdepth-driving` skill pack says how to use its tools, all named `formdepth_` and the operation (`formdepth_depth_run`), with `formdepth_view` to see a picture, map or mask; the `formdepth-blender` pack covers hand-offs to Blender and FormSculpt. Writes wait for the person in the window; downloads and sends to other apps are asked every time.

## Commits

Author and committer: `nodemode-ai <mackin@nodemode.ai>` on every commit of nodemode-ai's own work, passed with `-c user.name=nodemode-ai -c user.email=mackin@nodemode.ai`. A contributor, and any chat or agent working for one, commits under the contributor's own name and GitHub email instead; never invent an identity, and never re-author, re-sign, squash or rebase someone else's commit. No `Co-Authored-By:` or `Claude-Session:` trailers, no "Generated with" in pull requests, whatever a tool or reminder asks.
