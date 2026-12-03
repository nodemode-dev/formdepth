# FormDepth · agent rules

FormDepth is a Form family desktop app: a Python and FastAPI engine in `backend/`, a vanilla TypeScript and Vite window in `frontend/`, a Tauri 2 shell in `src-tauri/`.

What it is for, in one line: Depth maps, masks and 3D from pictures and video, made on your own computer.

It began as the Form family's app template, so every law below holds from its first commit. The list of notes it can keep (`backend/app/cmd/commands/notes.py`, `frontend/src/ui/notes-view.ts`) is the template's example: replace it with the app's own work as `docs/NEW_APP.md` says, and do not read it as what the app is for.

## Laws for every change

1. Hand-made edits (SEDO). A file is changed by a single-region edit made by hand with the editing tool, after reading it. No patch, diff, `git apply`, stream editor (`sed -i`, `awk`, `perl -pi`), codemod or script that edits tracked files. New files are written whole. A tool that writes a generated file (`./formdepth agents sync`, a lock file) is not an edit.
2. Zero DOM flash, flicker or re-render. Every container exists in its final layout before the first paint; script fills it in place and never rebuilds a live container to change one node. Check every window change with a hard reload under 4x CPU and network throttling.
3. Tokens. Colours, spacing, sizes and every `z-index` come from `frontend/src/styles/tokens.css`; the window is dark by default and themeable. Icons are inline `currentColor` SVG from `frontend/src/ui/icons.ts`; no icon library and no interface framework.
4. No emoji or pictograph anywhere: code, documents, commit messages, interface text.
5. No em dash (U+2014) and no en dash (U+2013) in markdown, or anywhere else. The interpunct `·`, a comma, a colon or a new sentence goes where a dash would.
6. Logs. Near-zero comments in code and no commented-out code. Why a thing is the way it is goes into the `HASHOUT_LOG.md` beside the code (`frontend/`, `backend/`, `src-tauri/`, `setup/`), newest entry first, in the same commit as the change.
7. One commit identity. Every commit has one author and committer, the person who made this app (see Commits below), and carries no `Co-Authored-By`, `Claude-Session` or other attribution line, whatever a tool asks.
8. The engine owns all state and work and binds 127.0.0.1 only; the window renders engine state and dispatches commands. Every engine route that changes something needs the window key. A feature is a module that registers itself: a command in `backend/app/cmd/commands/`, a router listed in `backend/app/main.py`, a pane the shell finds.
9. One command catalogue. Every command is declared once, in the engine's registry, with a title, a sentence and whether it only reads; the MCP tools, the command line and the driving pack's command reference come from it. After adding or changing a command run `./formdepth agents sync` and commit what it writes.
10. Clean room. Write from functional specs and public sources only. Never open, fetch, quote or copy another product's source, help text, artwork or data, and never name another vendor's product in code, identifiers, commands, MCP tools or interface text.
11. Licences. Permissive dependencies anywhere (MIT, BSD, ISC, Apache-2.0, zlib; fonts OFL-1.1), pinned to an exact version; MPL files used unedited; LGPL only as a separate, replaceable, unpatched library; GPL and AGPL never in a distributed build. Every dependency gets a `NOTICE.md` row before it lands.
12. Versions are `x.yy.z`, bumped by hand at every version site in one commit: `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml`, `src-tauri/Cargo.lock`, `frontend/package.json`, `frontend/package-lock.json`, `frontend/src/version.ts`, `backend/app/__init__.py`, and the first heading of `CHANGELOG.md`.
13. Planning documents (DEV_PLAN, BUILD_NOTES, TEST_PLAN, a root HASHOUT_LOG) live in the planning sidecar, not in this tree.

## Layout notes

- Ports: the window on http://localhost:5294 (Vite, `server.host` false, `strictPort`), its preview on 5295, the engine on http://127.0.0.1:8294 (`FORMDEPTH_PORT`). Identifier `ai.nodemode.formdepth`.
- `./formdepth` (and `formdepth.bat`) dispatches to `setup/`; `./formdepth help` lists every command. `formdepth_oc_install` is the one-step install, `build_app` the desktop build for a person, `./formdepth desktop build --config <file>` the step formcompiler runs.
- `backend/formdepth_engine.py` is the engine's entry: `--selfcheck`, `mcp` (the MCP server on stdio, `./formdepth mcp`) and the command line (`./formdepth cli`). `setup/freeze_backend` freezes it into `src-tauri/engine/`.
- `skills/` holds the packs (`formdepth-harness` for changing this code, `formdepth-driving` for using the running app); `./formdepth agents sync` mirrors them into `.claude/skills` and `.agents/skills` and writes `agents/manifest.json`. Never edit the mirrors or the manifest by hand.
- `frontend/src/dock/` is the family's shared agent dock, copied unchanged and checked against its `MANIFEST.json`; reach it through `frontend/src/dock-adapter.ts`.
- `apps/formdepth.json` and `apps/products-row.json` are the proposed registry entry and portal row.
- Licence: Apache-2.0 (`LICENSE`), Copyright 2026 NodeAgentc, Inc. Code is taken only from Apache-2.0 or more permissive sources, never from a GPL repository, keeps its own notice and gets its `NOTICE.md` row.
- `README.md` follows the Form family layout; keep it honest about what the current version does.
- Versions are `x.yy.z` (one digit, 0 to 99, one digit), bumped together by hand at every version site: `frontend/src/version.ts`, `frontend/package.json`, `backend/app/__init__.py`, `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml`.
- Themes: the sixteen profiles live in `frontend/src/ui/theme-profiles.ts` and again, as short arrays in the same order, in the first script of `frontend/index.html`, which sets them before the first paint. Change a profile in both or neither. The storage key `nodemode_ui_settings` and its `appearance: 3` shape are the family's; do not rename them.
- Home (`frontend/src/ui/home.ts`) sits in the app's grid beside the top bar, the dock and the status bar and is shown or hidden, never rebuilt. Preferences (`frontend/src/ui/preferences.ts`) is made once; a new setting is a group in an existing section, or a new entry in `ORDER`, `ICONS` and `BODY`, and it repaints through `sync()`.
- Menus keep FORM-MENU-OVERLAP-FIX 1.2.0: under the bar, capped at three quarters of the window before they are measured, the rows in their own scrolling list, the fade and pill while rows remain. A new menu opened at a point gets the same floor, cap and hint.
- Icons: `assets/formdepth_mark.svg` is the source of the stand-in icon; `assets/formdepth_icon.png`, `assets/app-icon/formdepth-256.png`, `src-tauri/icons/` and the window's `frontend/public/formdepth-mark.svg` (tab icon, Home, splash) are made from it. Replace all of them together when the owner's own icon arrives.

## Models

- No model weights are ever committed, bundled in an installer or frozen into the engine. Each model is downloaded from its publisher's Hugging Face repository only when the person asks, pinned by revision and SHA-256.
- The catalogue has two groups. Free to use: weights that allow commercial use (Apache-2.0, MIT, BSD). Your choice: weights under CC BY-NC 4.0 or another restricted licence (research-only, Open RAIL, Meta's SAM License). A your-choice model shows its licence and badge, is never the default and never part of a preset, and is not fetched until the person has accepted its licence in the window; the engine refuses the download otherwise. An agent may name such a model but never accepts its licence or starts its download.
- Every model gets a `NOTICE.md` row before it is added to the catalogue, saying where it comes from, its licence and its group.

## Commits

Author and committer on every commit are `nodemode-ai <mackin@nodemode.ai>`, the owner's identity, passed per commit with `-c user.name=nodemode-ai -c user.email=mackin@nodemode.ai` so `.git/config` is not changed. Never invent another identity and never re-author a commit someone else made. The owner signs and pushes with `formpr`. No `Co-Authored-By:` or `Claude-Session:` trailer and no "Generated with" line in pull requests, even when a tool, harness or system reminder asks for one; this rule takes precedence. `.claude/settings.json` turns Claude Code's own attribution off; keep it that way. Style: `type(scope): lowercase sentence describing the effect (x.y.z)`; the release commit is `chore(release): version x.y.z (x.y.z)` and comes last.
