# Releasing

FormDepth builds nothing for release in its own repository. formcompiler (nodemode-dev/formcompiler) builds, signs and drafts every release from its registry entry for FormDepth, and its publishing pipeline feeds the download store and the download index at formai.tools. This repository's job is to land a version bump on main with CI green. `docs/RELEASE.md` is the in-repo version of this page.

## The release flow

1. **The work** lands on main through pull requests, each merged with a merge commit ([[Development-Workflow]]).
2. **The release commit** is the last of a series: `chore(release): version X.Y.Z (X.Y.Z)`. It changes every version site (below) and adds the release's section to the top of `CHANGELOG.md`.
3. **The pull request.** The owner's `fpush` (or `formpr`) signs the commits, opens the pull request and merges it with a merge commit when `ci.yml` passes.
4. **The build.** The owner runs `formai-build`, which creates or moves `compile_vX.Y.Z` to main's head and starts formcompiler. Nobody pushes a `compile_v*` branch by hand.
5. **The gate.** formcompiler checks that the branch's version matches `src-tauri/tauri.conf.json` and that `ci.yml` passed on that commit.
6. **The builds.** On each runner, from a fresh checkout: `./formdepth install --lite`, `./formdepth install-desktop`, `./formdepth desktop build --config [file]` (the registry's `contract` mode). Targets: macOS arm64 and x64, Linux x64, Windows x64. The experimental Android extra runs `setup/build_android "$FORMCOMPILER_VERSION"` ([[Android]]); its failure does not block the release.
7. **Publish.** formcompiler drafts the release `formdepth-vX.Y.Z` on its release page, with form-app.json and `formdepth-skills-vX.Y.Z.zip` (the driving, blender and harness packs) beside the installers; the owner reviews and publishes it.

`docs/RELEASE.md` says the draft is tagged on this repository; the README's download links point at formcompiler's release page. Treat formcompiler's release page as where the files are.

## Version sites

The v0.10.0 release commit (`git show --stat c3313f4`) changed these:

| File | What changes |
| --- | --- |
| `src-tauri/tauri.conf.json` | `version` (formcompiler and the Android build read it here) |
| `src-tauri/Cargo.toml`, `src-tauri/Cargo.lock` | the shell crate |
| `frontend/package.json`, `frontend/package-lock.json` | `version` (both fields of the lock) |
| `frontend/src/version.ts` | `VERSION` (the dispatcher's banner reads it) |
| `backend/app/__init__.py` | the engine's version |
| `README.md` | the version badge and the `Status: Live - vX.Y.Z` badge |
| `skills/formdepth-driving/SKILL.md`, `skills/formdepth-harness/SKILL.md` and their mirrors | `pack-version` |
| `CHANGELOG.md` | the release's section |

`integrations/blender/formdepth_link/blender_manifest.toml` and the Blender pack's `pack-version` move only when they changed in the release.

## The CHANGELOG

Newest first. Each section opens with one sentence, then Added, Changed and Fixed written for the person using the app, then "For developers". formcompiler publishes it as the release notes, so write it plainly.

## Before the pull request

- `./formdepth agents sync` writes nothing new and `./formdepth agents check` is clean.
- `skills/formdepth-harness/scripts/mcp_smoke.py --root .` passes.
- The engine's self-check names the new version.

## Secrets

This repository holds no signing key, certificate or release token, and its workflows must never be given one. formcompiler holds the Apple and Windows signing identities and the Android release key (`FORMAI_ANDROID_*`).

## Related

[[Development-Workflow]] · [[Desktop-Shell]] · [[Android]]
