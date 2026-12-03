# Changelog

Every release of FormDepth, newest first. Each section is the release notes formcompiler publishes: what changed for the person using the app, then what changed for developers.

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
