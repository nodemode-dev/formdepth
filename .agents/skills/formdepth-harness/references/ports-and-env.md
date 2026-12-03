# Ports, environment and data folder

## Contents

- Ports
- Environment variables
- Files the engine keeps in its data folder

## Ports

| Service | Address | Notes |
| --- | --- | --- |
| Window | http://localhost:5294 | Vite dev server, `server.host` false, `strictPort`. |
| Preview | http://localhost:5295 | `vite preview` of the built window, also strict. |
| Engine | http://127.0.0.1:8294 | FastAPI, loopback only; `FORMDEPTH_PORT` moves it. |

The three numbers live in `setup/lib.sh`, `frontend/vite.config.ts` and `backend/app/core/config.py`. When a task gives an agent its own ports, set `FORMDEPTH_PORT` for the engine; the window's proxy reads the same variable. The boot scripts and the window refuse an engine port that is taken, or that is the window's or the preview's, with one sentence naming the port and exit 1; read it and choose another port. Never stop a process you did not start.

## Environment variables

Set them in the shell. A `backend/.env` file is read with `setdefault`, so a real environment variable wins; never commit one. The tree is the authority: search for `FORMDEPTH_` to find every reader.

| Variable | Read by | Meaning |
| --- | --- | --- |
| `FORMDEPTH_PORT` | setup scripts, engine, `frontend/vite.config.ts` | The engine's port (default 8294), and the port the development window proxies to. |
| `FORMDEPTH_DATA_DIR` | engine | The data folder. Default: the platform's app data folder under `FormDepth`. |
| `FORMDEPTH_PORTABLE` | engine | `1` keeps the data beside the app, in `FormDepthData`. |
| `FORMDEPTH_DIST` | engine, `setup/serve` | A built window folder to serve instead of `frontend/dist`. |
| `FORMDEPTH_DESKTOP` | engine | `1` when the desktop shell started the engine. |
| `FORMDEPTH_CORS_ORIGINS` | engine guard | Extra window origins accepted, for development only. |
| `FORMDEPTH_API_DOCS` | engine | `1` turns on the generated API pages. |
| `FORMDEPTH_LOG_LEVEL`, `FORMDEPTH_LOG_BYTES` | engine | The log's level and size before it rotates. |
| `FORMDEPTH_WINDOW_KEY_STDOUT` | engine guard | Set by the desktop shell: the window key is handed over on standard output instead of in the page. |
| `FORMDEPTH_CLAUDE_BIN`, `FORMDEPTH_CODEX_BIN`, `FORMDEPTH_CURSOR_BIN`, `FORMDEPTH_ANTIGRAVITY_BIN` | the dock's agent programs | A program path to use instead of the one found on `PATH`. |
| `FORMDEPTH_ENGINE_URL`, `FORMDEPTH_MCP_URL`, `FORMDEPTH_TAB_TOKEN`, `FORMDEPTH_TERMINAL`, `FORMDEPTH_TERMINAL_DIR` | set by the engine in a dock tab | How a program in a dock tab reaches this engine; not set by hand. |
| `FORMDEPTH_PYI_ARCH`, `FORMDEPTH_RUST_TOOLCHAIN` | `setup/freeze_backend`, `setup/lib.sh` | Build only: PyInstaller's architecture, the Rust toolchain. |

## Files the engine keeps in its data folder

| File | Purpose |
| --- | --- |
| `notes.json` | The document: format `formdepth-notes`, its revision, the next id and the notes. Written whole and moved into place, so a crash never leaves half a file. |
| `session.token` | The window key of this start, mode 0600; sent as the header `x-formdepth-token`. |
| `engine.lock` | The pid of the engine that holds the folder, so a second engine on the same folder refuses to start. |
| `engine.port` | The running engine's pid and port; the stdio MCP server and `cli` read it to bridge to that engine. |
| `agents.json`, `agents.key` | The person's standing choice for outside agents (ask, allowed, blocked, and the programs always allowed), sealed with the key so a hand edit is noticed and falls back to asking. |
| `Logs/formdepth-engine.log` | The engine's log, rotated by size. |
