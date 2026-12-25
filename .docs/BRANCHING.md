# Branching and release model

FormDepth has one owner and a small set of contributors, people and agents alike, so the model is light: one protected release branch, short-lived work branches, every change through a pull request.

```
main ─────●──────────●──────────●───── always releasable, tagged v*.*.* by formcompiler
           \        /  \        /
            feat/<topic>  fix/<topic>     short-lived, deleted after merge
```

| Branch | Role | Rules |
| --- | --- | --- |
| `main` | the release branch, releasable at any commit | CI (`.github/workflows/ci.yml`) must pass before anything lands. No force-push |
| `feat/<topic>` | new capability | from main, pull request back to main |
| `fix/<topic>` | a bug fix | from main, pull request back to main |
| `docs/<topic>` | README, manual, wiki, logs only | from main, pull request back to main |
| `chore/<topic>` | tooling, scripts, dependencies, CI | from main, pull request back to main |
| `compile_vX.Y.Z` | the release build trigger | created or moved only by the owner's `formai-build`; never pushed by hand |

## Workflow

1. `git switch main && git pull`, then `git switch -c feat/<topic>`.
2. Commit in small steps, in the form `type(scope): lowercase sentence (x.y.z)`. nodemode-ai's own work is committed as `nodemode-ai <mackin@nodemode.ai>`; a contributor, and any chat or agent working for one, commits under the contributor's own name and GitHub email, and nobody else's commits are re-authored, re-signed, squashed or rebased. No emoji and no attribution trailers.
3. Each commit that changes code adds its entry to the `HASHOUT_LOG.md` beside that code.
4. The owner signs and pushes nodemode-ai's work with `formpr` (or `fpush`), which opens the pull request into main. A contributor pushes to a fork and opens the pull request from it.
5. **Merge with a merge commit.** Never squash and never rebase-merge, so each commit keeps its signature and its log entry.

## Versions and tags

- Semver written with dots: `x.yy.z`, the first and last one digit, the middle 0 to 99; after v0.9.9 comes v0.10.0.
- Bump every version site by hand in one commit, the last of a release series: `chore(release): version X.Y.Z (X.Y.Z)`. The sites are listed on the wiki's Releasing page.
- Tags read `v` and three numbers with dots (`v0.10.0`) and belong to main only. formcompiler sets them for the gated commit.

## Releases

After the release commit lands on main, the owner runs `formai-build`, which creates or moves `compile_vX.Y.Z` to main's head. formcompiler waits for `ci.yml` on that commit, builds macOS, Windows and Linux plus the experimental Android extra, and drafts the release `formdepth-vX.Y.Z` for the owner to publish.

## Wiki

Edit pages in `.docs/wiki/`, never in the GitHub wiki UI. `.github/workflows/wiki.yml` publishes the folder when it changes on main. The GitHub wiki must have one page created by hand once before the first publish.
