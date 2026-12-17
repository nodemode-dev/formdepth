# Window

The window is the frontend in `frontend/src/`: vanilla TypeScript built with Vite, no interface framework, no icon library. It renders the engine's state and dispatches commands; it never keeps its own copy of the project. Every container exists in its final layout before the first paint, and script fills it in place.

## Layout

| Path | What lives there |
| --- | --- |
| `frontend/index.html` | the grid, and a first script that sets the theme, `data-shell` and Android's `data-platform` and `data-form` before the first paint |
| `frontend/src/main.ts`, `frontend/src/app.ts` | start-up and the import order of modules |
| `frontend/src/ui/modules.ts` | `registerModule`: a hidden section, a switcher button and a `module.<id>` command with Mod+1 to Mod+4 |
| `frontend/src/ui/workspace.ts`, `viewer.ts`, `left-column.ts`, `results-side.ts`, `run-bar.ts`, `adjust-panel.ts`, `develop-panel.ts`, `masks-panel.ts`, `links-panel.ts` | the Depth module |
| `frontend/src/ui/library.ts` | the Library module |
| `frontend/src/ui/video-module.ts` and the other `video-*.ts` files | the Video module ([[Masks-and-Video]]) |
| `frontend/src/ui/depth3d.ts`, `depth3d-panels.ts`, `relief-scene.ts` | the 3D module |
| `frontend/src/ui/panel.ts`, `frontend/src/ui/slider.ts` | side-column sections and sliders (adapted from FormLit) |
| `frontend/src/ui/home.ts`, `manual-page.ts`, `models-page.ts`, `providers-page.ts` | Home and its pages |
| `frontend/src/ui/commands.ts` | `Commands`: window commands with title, summary, icon, group and keys; system keys are refused |
| `frontend/src/ui/menubar.ts` | `MENUS`: the one menu list for the in-window bar and the macOS menu bar |
| `frontend/src/ui/titlebar.ts`, `frontend/src/ui/topbar.ts` | FormDepth's own titlebar on Linux and Windows; the top bar's buttons |
| `frontend/src/ui/command-palette.ts` | Search Commands |
| `frontend/src/ui/preferences.ts` | Preferences: `ORDER`, `ICONS` and `BODY` |
| `frontend/src/ui/themes.ts`, `frontend/src/ui/theme-profiles.ts` | the twenty-six themes |
| `frontend/src/ui/interface-size.ts`, `frontend/src/ui/ui-scale.ts` | interface size |
| `frontend/src/ui/suite-strings.ts` | the interface text added for agents, providers, menus, the titlebar and Android (English only) |
| `frontend/src/ui/android.ts`, `frontend/src/ui/termux.ts`, `frontend/src/ui/infer.ts` | Android: the bridge, Termux, onnxruntime-web |
| `frontend/src/styles/tokens.css` | every colour, size, spacing and `z-index` |
| `frontend/src/io/` | the engine's API, the catalogue, the live channel, providers, outside agents |
| `frontend/src/dock/`, `frontend/src/dock-adapter.ts`, `frontend/src/dock-outside.ts` | the shared agent dock and FormDepth's adapter to it |

## How it works

Modules register themselves; `main.ts` imports them, and the import order decides the order of sections that prepend themselves (add new modules after `run-bar`). Each module's grid exists before the first paint, empty states included. Pictures and frames arrive as blobs fetched with the window key and decoded off screen before they replace what is shown. Depth is coloured in the window through the tone table and a colour ramp, so moving a slider never fetches.

The menu bar is `MENUS` in `menubar.ts`, items named by command id. Window commands come from `Commands`; the Commands menu lists the engine catalogue. On macOS the same list is sent to the shell (`menu_set`), and the window draws no menu. Menus keep the family's FORM-MENU-OVERLAP-FIX 1.2.0: under the bar, capped at three quarters of the window, rows in their own scrolling list, a pill while rows remain.

## The contract

1. Zero flash: never rebuild a live container to change one node. Check every window change with a hard reload under 4x CPU and network throttling.
2. Colours, spacing, sizes and every `z-index` come from `frontend/src/styles/tokens.css`. Icons are inline `currentColor` SVG from `frontend/src/ui/icons.ts`.
3. A theme profile lives in `theme-profiles.ts` and again, as short arrays in the same order, in the first script of `frontend/index.html`. Change both or neither. Keep the family's storage key `nodemode_ui_settings`.
4. A new setting is a group in an existing Preferences section, or a new entry in `ORDER`, `ICONS` and `BODY`, repainted through `sync()`.
5. Never edit `frontend/src/dock/`; it is checked against its `MANIFEST.json`. Reach it through `dock-adapter.ts`.
6. A change a person can see goes into `docs/MANUAL.md`, which Home's Manual serves from `/api/docs/manual`.

## Gotchas

- Vite runs with `server.host` false and `strictPort`; a port in use stops it with a sentence rather than moving.
- `tone.ts` must match the engine's `adjust.py` exactly ([[Depth-and-Develop]]).
- three.js is a separate chunk loaded the first time 3D is shown.
- onnxruntime-web's WebAssembly file (about 29 MB) is in every build's window folder but loaded only on Android.

## Related

[[Architecture]] · [[Desktop-Shell]] · [[Manual-Settings-and-Keys]]
