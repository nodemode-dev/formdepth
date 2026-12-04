# Changelog

Every release of FormDepth, newest first. Each section is the release notes formcompiler publishes: what changed for the person using the app, then what changed for developers.

## 0.3.0

FormDepth makes depth maps from your pictures, with models you choose to download.

For the person using it:

- Models: Home's Models page lists ten models from their publishers on Hugging Face. Depth Anything V2 Small and Depth Anything 3 Small, Base, Large 1.1, Mono Large and Metric Large are free to use. V2 Base and Large and Depth Anything 3 Giant 1.1 and Nested Giant Large 1.1 are for non-commercial use: each downloads only after you tick its licence box, and only you can tick it.
- Downloads show their progress, continue where they stopped after Cancel or a restart, and keep nothing that fails its SHA-256 check. Remove frees the space.
- Pictures: drop PNG, JPEG, WebP, BMP or TIFF pictures anywhere on the window, or use Choose files (Ctrl+O, Cmd+O) or Open a folder. FormDepth keeps its own copy of each, so moving the original later loses nothing.
- The workspace: a strip of pictures, a stage you can zoom and drag, and a column with Depth, Picture, Wipe and Side by side, 170 colour maps that recolour at once, a histogram, Export and every map made for the picture.
- Depth maps: Make depth (Ctrl+Enter) or All pictures, with the input size you choose. Each map is a 16-bit PNG from 0 to 65535 and a float TIFF from 0 to 1, near white, and on request an 8-bit PNG, a colour PNG or an EXR of the model's own values, in metres for the metric models. Paths in any language work.
- A picture with nothing to measure is refused with a sentence instead of giving a black file, and the rest of a batch goes on.
- Home shows this computer's project and the formats FormDepth reads. The template's notes view is gone from the window.

For developers:

- `backend/app/models/`: the catalogue pinned by revision, size and SHA-256 per file; the store; resumable, hash-checked downloads; the licence record. `model.accept_licence` and `model.withdraw_licence` are window-only.
- `backend/app/depth/`: ONNX Runtime for V2 Small, PyTorch for V2 Base and Large and the DA3 family, the NaN and flat-map guards, the PNG, TIFF, EXR and colour writers (EXR written by FormDepth itself), the colour maps and a one-at-a-time job queue. `backend/app/project/` keeps the project.
- New commands: `model.list`, `model.get`, `model.download`, `model.cancel`, `model.remove`, `project.list`, `project.add`, `project.remove`, `project.clear`, `depth.run`, `depth.stop`, `depth.status`, `depth.runtime`, `depth.colour_maps`, `export.result`. Refusals start with `licence_not_accepted`, `model_not_installed`, `runtime_missing` or `flat_map`.
- `./formdepth install-ml [--torch] [--index-url URL]` installs the optional model runtime from `backend/requirements-ml.txt` and `backend/requirements-torch.txt`; the engine still starts on `requirements.txt` alone.
- `./formdepth cli depth run PICTURE...` makes depth maps without the engine; a headless `model.download` now waits for its files.
- Depth Anything 3 0.1.1's and Depth Anything V2's network code is vendored unchanged in `backend/vendor/` with its Apache-2.0 licence; the `depth_anything_3` package and its GPL dependency `evo` are not installed. The freeze packs the folder.
- The window: `io/depth-api.ts`, `ui/model-store.ts`, `ui/project-store.ts`, `ui/models-page.ts`, `ui/workspace.ts`, `ui/viewer.ts`, `ui/results-side.ts`, `ui/run-bar.ts`, `ui/drop.ts`, with `styles/models.css`, `styles/workspace.css` and `styles/side.css`.
- The driving pack gains `depth-and-models`, the harness pack `add-model`.

## 0.2.0

FormDepth gets the Form look. The work it does is still the template's list of notes; depth arrives in 0.3.0.

For the person using it:

- Home: FormDepth opens on a Home page with a side panel you can resize or hide, a drop zone for pictures, folders and video, recent projects, a Models page and what each coming version brings.
- Preferences: a panel with its section names in a rail beside it, joined by a wire that follows the section you are in. Sections fold, and the rail folds down to its icons.
- Sixteen themes, AMOLED Black among them, nine accent colours or any colour you pick, and Compact, Standard or Comfortable density. Your theme is there from the first frame, with no flash of another one.
- You can choose whether FormDepth opens on Home, and reset every preference with two clicks.
- The menu stays under the top bar, is at most three quarters of the window tall, and shows a small pill at its bottom while more rows are below. Before, it began just inside the bar and could reach the bottom of the window.
- The tab, the desktop splash and Home show FormDepth's mark, and the splash's bar is the family orange.
- Keys: Ctrl+Comma (Cmd+Comma on a Mac) opens Preferences; the arrow keys, Home and End move through the Preferences rail and the menu.

For developers:

- `ui/theme-profiles.ts` holds the profiles and `ui/themes.ts` adds `setProfile`, `setAccent`, `setDensity` and `onAppearance`; `index.html` repeats the profiles so they apply before the first paint.
- `ui/home.ts` and `ui/preferences.ts` are new modules, with `styles/home.css` and `styles/prefs.css`; the top bar gains Home and Preferences buttons.
- `docs/MANUAL.md` describes the window for people; the harness pack's add-pane guide covers Home, Preferences, appearance and menus.

## 0.1.0

The first version.

For the person using it:

- A desktop window that keeps a list of notes: add a note, remove one, clear the list. The engine on your computer holds the notes; the window shows them.
- An agent dock in the window, and an MCP server, so an agent program can read and change the same list.
- Nothing is sent over the network.

For developers:

- `./formdepth` boots the engine on 127.0.0.1:8294 and the window on http://localhost:5294; `install`, `install-desktop`, `desktop dev`, `desktop build`, `doctor`, `mcp`, `cli`, `agents`, `build`, `serve`, `freeze`, `clean` and `version` work on macOS, Linux and Windows (`formdepth.bat`).
- One command catalogue in the engine feeds the MCP tools, the command line and the driving skill pack's reference; `./formdepth agents sync` writes `agents/manifest.json` and the mirrors, and `agents check` fails on drift.
- `ci.yml` type-checks and builds the window, compiles, self-checks and probes the engine, checks the scripts and runs `agents check`.
- `apps/formdepth.json` and `apps/products-row.json` propose the registry entry and the portal row.
