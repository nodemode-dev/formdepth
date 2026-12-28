# Development Workflow

How changes are made to FormDepth: the laws in `CLAUDE.md`, the checks CI runs, and how a change gets to main. The branch model is in `.docs/BRANCHING.md`; releases are on [[Releasing]].

## Conventions

| Rule | What it means |
| --- | --- |
| Surgical edits (SEDO) | A file is changed by a single-region edit made by hand after reading it. No patch, diff, `git apply`, stream editor, codemod or script that edits tracked files. New files are written whole. Generated files (`./formdepth agents sync`, lock files) are not edits |
| Zero flash | Every container exists in its final layout before the first paint; script fills it in place. Check with a hard reload under 4x CPU and network throttling |
| Tokens | Colours, spacing, sizes and every `z-index` come from `frontend/src/styles/tokens.css`; icons are inline `currentColor` SVG |
| No comments in code | Near-zero comments and no commented-out code. Why a thing is so goes into the `HASHOUT_LOG.md` beside the code (`frontend/`, `backend/`, `src-tauri/`, `setup/`, `android/`, `integrations/`), newest entry first, in the same commit |
| No emoji, no long dashes | none in code, documents, commit messages or interface text |
| Versions | `x.yy.z` with dots, bumped by hand at every version site in one commit ([[Releasing]]) |
| Commits | nodemode-ai's own work: author and committer `nodemode-ai <mackin@nodemode.ai>`, passed per commit. A contributor, and any chat or agent working for one, commits under the contributor's own name and GitHub email, and nobody else's commits are re-authored, re-signed, squashed or rebased. No attribution trailers. Style: `type(scope): lowercase sentence (x.y.z)` |
| Clean room | functional specs and public sources only; never another product's source, help text or artwork |
| Licences | permissive dependencies pinned to an exact version, each with a `NOTICE.md` row; never GPL or AGPL in a build |
| Planning documents | DEV_PLAN, BUILD_NOTES, TEST_PLAN and a root HASHOUT_LOG live in the planning sidecar, not in this tree |

Read `CLAUDE.md` before changing code; its laws bind people and agents alike. The harness pack (`skills/formdepth-harness/`) has a sub-skill for each kind of change: `add-command`, `add-model`, `add-bridge`, `add-pane`, `add-router`, `android-providers-menus`, `install-and-boot`, `laws-and-logs`, `verify`.

## What CI checks

`.github/workflows/ci.yml` runs on every push to main and `compile_v*`, and on pull requests:

| Job | Steps |
| --- | --- |
| frontend | `npm ci`, `npm run typecheck`, `npm run build` (Node from `.nvmrc`) |
| backend | Python 3.12, `requirements.txt` and `requirements-dev.txt`, compile every module, `formdepth_engine.py --selfcheck`, `pytest` on `backend/tests` (window authority and MCP), boot the engine and probe `/api/health` |
| scripts | `bash -n` on every shell script and its executable bit; no U+2013 or U+2014 in tracked markdown and no pictograph in tracked text |
| agents | `./formdepth agents check` (catalogue, manifest, references, mirrors, pack gates), then `skills/formdepth-harness/scripts/mcp_smoke.py` drives the MCP server over stdio on a throwaway data folder |

`.github/workflows/wiki.yml` publishes `.docs/wiki` to the GitHub wiki when it changes on main.

## A change, start to finish

1. Branch from `main`: `feat/<topic>`, `fix/<topic>`, `docs/<topic>` or `chore/<topic>`.
2. Make the change by hand. Add its `HASHOUT_LOG.md` entry. If a person can see it, update `docs/MANUAL.md`; if it changes a command, run `./formdepth agents sync`.
3. Run what CI runs: `npm run typecheck` and `npm run build` in `frontend/`, the engine's self-check and tests, `./formdepth agents check`.
4. Commit under your own name and GitHub email (nodemode-ai's own work as nodemode-ai), and open the pull request from your fork. The owner signs and pushes nodemode-ai's work with `formpr` (or `fpush`), which opens its pull request.
5. The pull request merges into main with a merge commit when CI passes. Never squash, never rebase-merge.

## Related

[[Releasing]] · [[Getting-Started]] · [[Troubleshooting]]
