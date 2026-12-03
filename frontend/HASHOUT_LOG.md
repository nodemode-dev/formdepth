# FormDepth window · HASHOUT log

Why the window is the way it is. Newest entry first.

## The menu's mask and the wire's shade read their colour from tokens · 0.2.0 (src/styles/tokens.css, src/styles/menu.css, src/styles/prefs.css)

The kit's checker held clause 4.16 (no raw colour in CSS outside a custom property) against two lines: the menu's mask wrote `#000` and `rgb(0 0 0 / calc(1 - var(--menu-more)))`, and the wire's shade `#000000`. Both are black on purpose, a mask's ink and a shadow, and not theme colours, so two tokens hold them, `--mask-ink` and `--wire-shade`, in every theme. The fading stop is now `color-mix(in srgb, var(--mask-ink) calc((1 - var(--menu-more)) * 100%), transparent)`, which resolves to the same colours (Chrome computes `rgb(0, 0, 0)` and, with the hint showing, a fully transparent black at the bottom) and still animates through the registered `--menu-more`. Checked again in headless Chrome at the five sizes: the same tops, heights and hint as before, and the checker reports no SHOULD clause not held.

## Leaving Home skips a disabled control when it places the focus · 0.2.0 (src/ui/home.ts)

The focus fix above chose the workspace's first `input` or `button`, and in the notes view that is Clear, which is disabled while the list is empty; a disabled button refuses the focus, so in headless Chrome, leaving Home by pressing Enter on Workspace still left the focus on the body. The selector now skips disabled controls, so the focus lands in the note field. Checked the same way after the change.

## The splash's bar is the family orange · 0.2.0 (public/splash.html)

The window's default accent is now `#f97316`, and the splash still filled its bar in the template's lavender, so a first start went from one accent to another. The splash is served by the shell from its own origin and cannot read the window's storage, so it cannot know a person's chosen accent; it takes the default, which is what a first start shows anyway.

## The splash shows FormDepth's mark instead of a placeholder letter · 0.2.0 (public/splash.html)

The template's splash drew a grey rounded square with an F until the app had its own art. It now shows `formdepth-mark.svg`, the same file as the tab's icon, by a relative path the shell's splash window resolves next to it, under the shell's policy, which allows the app's own images. The mark is drawn at 88 pixels with 8 pixels pulled back above and below, because the icon's tile is inset in its square: the visible tile is the old square's 72 pixels, so the text and the bar under it stay where they were.

## The rail's tabs answer the arrow keys · 0.2.0 (src/ui/preferences.ts)

The rail says it is a `tablist`, so a keyboard user expects arrows inside it. Up and Left go to the previous tab, Down and Right to the next, both wrapping, and Home and End to the first and last; the tab that receives the focus is also chosen, so the column scrolls and the wire follows as with a click. Keys pressed elsewhere in the dialog are not touched.

## The focus follows the person between Home and the workspace · 0.2.0 (src/ui/home.ts)

Hiding Home with the focus inside it, or making the workspace inert with the focus there, dropped the focus on the page's body, and the next Tab started from the top of the window. When the focus was in the part being left, it now moves to the part being shown: into the workspace's first field or button, or onto Home's current page in its side panel. Focus that was elsewhere (the top bar, the dock) is left where it is, since the person did not lose their place. The move uses `preventScroll` so nothing scrolls under it.

## On AMOLED, Preferences is black where FormDeck's is · 0.2.0 (src/styles/prefs.css)

The groups are tinted by mixing `--bg-tertiary` into the card, which under AMOLED gives a dark grey that lights the pixels the theme exists to keep dark. As in FormDeck, under `data-oled` the column, the rail's list, the groups and the fold button take `--bg-primary`, pure black; the sections keep their edges and shadows, so they still read as cards.

## Under 760 pixels Preferences drops its rail and wire · 0.2.0 (src/styles/prefs.css)

A rail, a gap and a usable panel do not fit side by side in a narrow window, so below 760 pixels the rail, the wire and the port are not shown and the panel takes the window's width less the usual margin. Every section stays reachable by scrolling the column and folding what is in the way; the rail's state is unchanged and comes back when the window widens.

## The buttons that open Preferences say when it is open · 0.2.0 (src/ui/preferences.ts)

Every element marked `data-prefs-open` (the top bar's gear and Home's entry) has `aria-expanded` set true when the dialog opens and false when it closes, by any way: Done, the close button, Escape or a click on the scrim, all of which end in `Dialog.close`, which the dialog overrides once. A screen reader then hears the gear as an open popup, as FormDeck's `expandGears` does.

## The rail folds down to its icons, and stays that way · 0.2.0 (src/ui/preferences.ts, src/styles/prefs.css)

A button under the tabs collapses the rail to 60 pixels of icons, each tab a square, and turns its double chevron to point back; the panel takes the room it frees, keeping the pair centred, and the wire is redrawn from the narrower tab. The state is kept in `formdepth.prefsRailCollapsed` and applied when the dialog is made, before it is ever shown. The button's title, label and `aria-expanded` say which way it will go.

## A section folds by its head · 0.2.0 (src/ui/preferences.ts, src/styles/prefs.css)

Each section's head is a button that hides its body (`hidden`, `aria-expanded`) and turns its chevron a quarter; the card keeps its head, so the column gets shorter and the sections below move up, which the person asked for with the click. Going to a folded section from the rail opens it first. A fold redraws the wire and asks the spy again, since the current section may have changed under the column's top.

## The rail and the wire follow the column as it scrolls · 0.2.0 (src/ui/preferences.ts)

FormDeck's scroll spy: on the column's scroll, once per animation frame, the current section is the last one whose top has passed a line 24 pixels under the column's top, or the last section when the column is scrolled to its end (a short last section could otherwise never be current). Marking it moves the tab's fill and the wire. For 700 milliseconds after a tab's own smooth scroll the spy holds still, so the sections passed on the way do not flicker through the rail.

## A wire joins the chosen section's tab to the panel · 0.2.0 (src/ui/preferences.ts, src/styles/prefs.css)

The family's wire, FormDeck's geometry kept exactly: one SVG at the panel's top left with no size and visible overflow holds two paths, a 6-pixel shade 3 pixels low and a 2-pixel line in the muted text colour; it leaves the active tab's right edge, runs to a trunk 45 percent back across the rail's span, turns down or up through two 10-pixel arcs (a straight elbow when the drop is under 20 pixels) and enters the panel's left edge level with the bottom of its head, where a 14-pixel port with a filled centre sits on the edge. Positions are read from the boxes in one animation frame, at most one queued at a time (on open, on a new section, on the panel's resize and the window's), and the path's `d` and the port's `transform` are written only when they change. If the active tab is scrolled out of the rail, the rail scrolls it in before the wire is drawn. The wire and port draw under the tabs (`--z-base` against `--z-raised`), so the wire seems to come out from behind its tab.

## The section names float in a rail beside the panel · 0.2.0 (src/ui/preferences.ts, src/styles/prefs.css)

FormDeck's floating rail: a card of its own, 40 pixels to the left of the panel and as high as it at most, holding a tab per section with its icon and name. The panel moves right by the rail's width and the gap (`margin-left`) so the pair stays centred, and its width gives up the same room on a small window. The rail is a child of the panel, positioned past its left edge, so it opens, closes and moves with it and needs no layer of its own. A tab marks its section (accent fill, `aria-selected`) and scrolls the column to it, 12 pixels below the column's top.

## Reset All Preferences asks for a second click, not a dialog · 0.2.0 (src/ui/preferences.ts, src/styles/prefs.css)

FormDeck confirms its reset in a second dialog. Over this one a second modal would stack two scrims, so the button itself asks: the first click turns it into Click Again to Reset, a second click within the same focus removes every `formdepth.` key and the family's appearance key from this window's storage and reloads, and leaving the button or reopening the dialog disarms it. Nothing the engine keeps is touched. A browser `confirm()` was ruled out: it blocks the page and cannot be styled or themed.

## General: whether FormDepth opens on Home · 0.2.0 (src/ui/preferences.ts, src/styles/prefs.css)

A General section leads the dialog, as in FormDeck, with one switch: Open on Home when FormDepth starts, on by default. It writes `formdepth.startOnHome`, which Home reads when it mounts; turning it off does not leave Home now, it decides the next start. The box is read from storage each time the dialog opens, so a change made elsewhere is never shown stale.

## Density is a three-way switch · 0.2.0 (src/ui/preferences.ts, src/styles/prefs.css)

Compact, Standard and Comfortable as one segmented control (`.ui-seg`, written for this and kept general), with the chosen part filled in the accent and `aria-pressed` on each part. `setDensity` swaps the root class whose tokens change control and row heights and the top bar; the change shows at once, and the pre-paint script sets the class on the next start before anything is drawn.

## Any accent colour, through the system's own colour picker · 0.2.0 (src/ui/preferences.ts, src/styles/prefs.css)

A dashed circle with the palette icon after the nine swatches holds an `<input type="color">` laid over it at no opacity, so the system's picker opens and the circle is what is seen. Every `input` event calls `setAccent`, which takes only `#rrggbb`, so the window follows the picker live. When the accent is none of the nine, the circle turns solid and takes the accent as its icon colour, the input keeps the value, and none of the nine is marked.

## The accent is chosen from the family's nine colours · 0.2.0 (src/ui/preferences.ts, src/styles/prefs.css)

FormDeck's nine accents, orange first as the family default, as round swatches with an inner ring in the card's colour so a dark accent stays visible on a dark card. A click calls `setAccent`, which writes `--accent-color` and its dim twin on the root; every control, the wire and the rail tab follow from those two. The chosen one has a ring in the text colour rather than the accent, which would vanish against itself.

## Appearance shows the sixteen themes as swatches · 0.2.0 (src/ui/preferences.ts, src/styles/prefs.css)

One 28-pixel swatch per profile, in eight columns: the profile's own `--bg-secondary` filling it, its `--border-light` as the edge and a dot of its text colour in the corner, so a light theme reads as light and High Contrast as stark before it is chosen. The colours go in as custom properties set from script once, when the dialog is made, and the stylesheet draws from them. A click calls `setProfile`; `onAppearance` repaints the chosen swatch (accent border and ring), its `aria-pressed` and the theme's name under the grid, whether the change came from here, the top bar's switch or the palette. On opening, the focus lands on the chosen swatch.

## Three ways into Preferences, all one command · 0.2.0 (src/ui/topbar.ts, src/ui/home.ts)

A gear at the end of the top bar's tools, Preferences at the foot of Home's side panel (where FormDeck keeps it) and a third button under the drop zone's two. All three are `data-cmd="prefs.open"`, which `app.ts` already turns into the command, and the two that stand for the dialog carry `data-prefs-open`, `aria-haspopup="dialog"` and `aria-expanded`, kept true while the dialog is open by a later entry.

## Preferences is a dialog of sections, made once and kept · 0.2.0 (src/ui/preferences.ts, src/styles/prefs.css, src/main.ts, index.html)

FormDeck's Preferences (`frontend/src/ui/dialogs-file.ts`, `PreferencesDialog`, and `styles/app-dialogs.css`, Apache-2.0) rebuilt on this template's `Dialog`: a tall centred panel (`ui-scrim-center` drops the scrim's top padding for it alone) whose body is one scrolling column of sections, each a card with an icon, a name and a chevron over its groups; a group is a tinted inset card with an accent label in capitals. The dialog is made on the first `prefs.open` and kept, so opening it again shows the same nodes. The first section is Agents: the dock's Show or Hide (a `data-run` row runs the window command after closing the dialog) and how an outside agent reaches the MCP server. `prefs.open` takes Mod+Comma, the system's own key for preferences on a Mac.

## The top bar's Home button shows whether Home is open · 0.2.0 (src/ui/topbar.ts)

A Home button leads the top bar's tools, set apart from Undo and Redo by the existing gap. It runs `view.home` and carries `is-on` and `aria-pressed` while Home shows, painted from `homeShown()` at mount and from `onHome` after, so it is right on the first frame whichever of the two modules mounts first (`main.ts` imports Home before the top bar, so the command already exists when the button reads its title).

## Home and Workspace are window commands · 0.2.0 (src/ui/home.ts)

`view.home` shows Home or leaves it, `view.workspace` leaves it; both are in the menu's and the palette's Window group. They have no keys: Mod+H belongs to the system on a Mac and is reserved in `commands.ts`, and no other combination is obvious enough to be worth learning yet.

## Below 720 pixels Home trades its side panel for a row of pages · 0.2.0 (src/ui/home.ts, src/styles/home.css)

The shell already hides its commands column under 720 pixels. Home does the same with its side panel, its edge and its tab, and shows the three pages as a row of buttons at the top of the main area, which `page()` marks like the panel's (they share `data-page`); the drop zone stacks its icon, text and buttons. The row is in the markup from the start and only shown by the media query, so crossing 720 pixels changes styles and never the document.

## Home's side panel is resized by its edge and hidden by its tab · 0.2.0 (src/ui/home.ts, src/styles/home.css)

As FormDeck's home: a 4-pixel separator at the panel's right edge drags its width between 180 and 420 pixels and hides it below 120, and a tab on the edge hides or shows it. The width is a custom property on Home's own element, `--home-nav-w` (232 pixels from the tokens file until moved), and both are kept in `formdepth.homeNav` and `formdepth.homeNavHidden` and read when Home mounts, before the window is revealed, so a narrowed or hidden panel never shows at its default first. Dragging changes one property per pointer move and nothing is rebuilt.

## The Models page states the owner's model rule before the catalogue exists · 0.2.0 (src/ui/home.ts, src/styles/home.css)

The rule of `CLAUDE.md` § Models, in the person's words: nothing comes with FormDepth, each model is downloaded from its publisher when wanted, models free to use are one group and non-commercial or research-only ones the person's choice, shown with their licence and fetched only after it is accepted. The names in the free group are the ones verified for the plan on 3 December 2026; the page says the catalogue itself, with sizes and downloads, comes in 0.3.0.

## Start says what FormDepth makes, and in which version · 0.2.0 (src/ui/home.ts, src/styles/home.css)

Four cards (Depth maps, Masks, 3D, Your apps and agents), each with the version that brings it, the same versions `DEV_PLAN.md` and the README give, and the running version beside the heading. A person opening 0.2.0 sees what is coming and when, instead of buttons that do nothing; each card's line is removed when its version lands and the card becomes a way in.

## Recent projects has its place before there are projects · 0.2.0 (src/ui/home.ts, src/styles/home.css)

Start has a Recent projects section with See all, and the Recent page its own heading, both showing one quiet empty line until the engine has projects. The section and the page exist now so that 0.3.0 fills a list into a place that already has its size, rather than adding a section that pushes the page down. `.ui-btn-ghost` and `.ui-btn-sm` join the button styles for See all and the like.

## Start's drop zone says honestly when it will open files · 0.2.0 (src/ui/home.ts, src/styles/home.css)

FormDeck's hero, made for pictures and video: the depth icon, a title, a sentence, the formats FormDepth will read as chips (JPG, PNG, TIFF, EXR, HEIC, WEBP, MP4, MOV, WEBM), and Choose files and Open a folder. Nothing in the engine opens a project before 0.3.0, so a drop, Choose files and Open a folder all put one sentence in the status bar saying so, rather than a picker that leads nowhere. The drag-over state counts `dragenter` and `dragleave` so crossing a child does not drop it, and it changes only a border and a shadow, never a size.

## Home sits in the app's grid, beside the bar, the dock and the status line · 0.2.0 (src/ui/home.ts, src/styles/home.css, src/main.ts, index.html)

FormDeck's home page (`frontend/src/ui/home.ts`, Apache-2.0) is a fixed layer over the whole window. FormDepth's Home takes the commands column and the main area only (`grid-area: 2 / 1 / 3 / 3`, and down to the dock's row when the dock is at the right), so the top bar, the agent dock and the status bar stay in reach while it shows: an agent can be watched from Home. It is mounted once, before the window is revealed, and leaving it only sets `hidden`; the column and the notes underneath are never rebuilt, and they are `inert` while Home shows so the keyboard cannot reach what the eye cannot see. Its layer is `--z-raised`, under the top bar's `--z-chrome`, so the bar's menu still opens over it. The side panel follows FormDeck's: the app's mark and name, the pages (Start, Recent projects with a count, Models), the workspace, the agent programs (a `dock.toggle` button, which the dock's own focus keeper already treats as an invitation) and, at its foot, Local only. Pages switch by `hidden` and an `aria-current` on their button.

## The theme, accent and density are in place before the first paint · 0.2.0 (index.html)

A module script runs after the first paint, so a theme applied only by `themes.ts` would show Studio Dark for a frame and then switch. The page's first, classic script now reads `nodemode_ui_settings` and writes the profile's base tokens, `--surface-2`, the accent, `data-theme="light"` for Light and Sand, `data-oled` for AMOLED and the density class, as FormDeck's page does. It carries its own copy of the sixteen profiles as short arrays, in the order `--bg-primary`, `--bg-secondary`, `--bg-tertiary`, `--border-color`, `--border-light`, `--text-primary`, `--text-secondary`, `--text-muted`, `--canvas-bg`, `--grid-color`, then the surface; a profile changed in `src/ui/theme-profiles.ts` must change here too. The root's own background reads `--bg-primary`, so the space past the body is the theme's and not a fixed dark grey. Checked under 4x CPU and slow-network throttling with AMOLED, a green accent and Compact saved: the first animation frame already read `--bg-primary` `#000000`, the accent, `data-oled` and the density class, and the load had no layout shift.

## The tab shows FormDepth's mark · 0.2.0 (index.html, public/formdepth-mark.svg)

The page named an empty icon until the app had its own. `public/formdepth-mark.svg` is a byte copy of `assets/formdepth_mark.svg`, the stand-in icon's source, and the page names it as an SVG icon; the browser asks for it once and the engine serves it from the built window. When the owner's own icon arrives, both files change together.

## The menu keeps under the bar, takes at most three quarters of the window and shows what is below · 0.2.0 (src/ui/menu.ts, src/styles/menu.css)

The family's menu fix (FormVis 2.8.3 and 2.8.4, FORM-MENU-OVERLAP-FIX 1.2.0) applied to the one menu this window has, the top bar's, which is placed by CSS and has flat rows. It started at the menu button's bottom plus 4 pixels, 2 pixels inside the 40-pixel bar, and its cap, `100vh` less the bar and 32 pixels, let it run to the bottom edge. Removed:

`.ui-menu { position: absolute; top: calc(100% + var(--space-1)); ... max-height: calc(100vh - var(--topbar-h) - var(--space-8)); overflow-y: auto; ... }`

Its top is now the bar's bottom edge plus 4 pixels (the bar's height less the button's, halved, is added to the old offset), and `open()` sets the inline `max-height` to `min(75% of innerHeight, innerHeight - top - 4)` from the bar's real bottom before the menu is shown, so it never paints at the old size. The rows moved into `.ui-menu-list`, which scrolls; the card does not, so the mask fades the rows into the card's own colour and not the card, its border or its shadow. The 56 by 12 pixel pill with a down chevron sits 6 pixels above the bottom while rows remain below, is in place on the first frame (`no-fade` for one style read), fades out in 160 ms at the last row and back in over 490 ms, and does nothing under reduced motion. `scroll-padding-block-end` keeps an arrowed-to row out of the fade; Home and End reach the first and last rows; a window resize closes the menu rather than rebuilding it. There is no other menu opened at a point in this window outside the dock module, which is never edited. Measured in headless Chrome: at 1871x1080 and 1280x720 the menu fits (top 44 under a bar ending at 40, no hint); at 1000x480, 1000x420 and 800x320 it is 360, 315 and 240 pixels, exactly three quarters, its top 44, the hint at full opacity on opening and gone after End, with the focus on the last row.

## Sixteen Form themes, the family accent and three densities · 0.2.0 (src/ui/theme-profiles.ts, src/ui/themes.ts, src/styles/tokens.css, src/ui/icons.ts)

FormDepth takes FormDeck's theme profiles as they are (FormDeck `frontend/src/ui/themes.ts`, Apache-2.0): Studio Dark by default, NodeMode Dark, Light, GitHub Dark, Midnight Blue, Forest, Ember, Violet Haze, Slate, Mono Ink, Sand, Deep Ocean, Rose Noir, Terminal Green, High Contrast and AMOLED Black, with the family's orange accent `#f97316`, nine accent swatches and the same storage key and shape (`nodemode_ui_settings`, `appearance: 3`), so a theme chosen in one Form app reads the same in this one where they share storage. A profile writes only the base tokens (`--bg-*`, `--border-*`, `--text-*`, `--canvas-bg`, `--grid-color`, and `--surface-2` from FormDeck's `--bg-node`, falling back to `--bg-secondary`); everything else is mixed from them in `tokens.css`, which is why `--bg-input` became a `color-mix` instead of a fixed dark colour. A light profile sets `data-theme="light"` so the light block's hover, scrim, status colours and shadows apply; AMOLED sets `data-oled`, whose block turns the mixed surfaces black too, since a mix of black and black-grey is not black. Intensity is left out until something in this window needs it.

`themes.ts` keeps its exports: `currentTheme` and `onTheme` still speak of dark and light for the dock and the top bar, `setTheme('light')` chooses the Light profile and `setTheme('dark')` the dark profile used last (`lastDark`), so the top bar's switch and the palette's Switch Light and Dark still do one thing. `setProfile`, `setAccent` and `setDensity` are new, and `onAppearance` tells Preferences of any change. Writes go through `getPropertyValue` and `classList.contains` first, so choosing the same theme twice touches nothing. Density changes `--ctl*`, `--row-h` and `--topbar-h` through two classes on the root; the shift it causes follows the person's own click. New tokens for the pages that follow (`--home-*`, `--prefs-*`, `--swatch`, `--z-selected`) are in the one tokens file, and the icons (home, settings, depth, image, video, cube, agent, palette, sliders, chevrons, fold and the rest) are drawn in the template's 24-unit stroke style.

## A command that only reads shows its answer · 0.9.0 (src/ui/answer.ts, src/ui/run.ts, src/styles/dialogs.css)

Run from the palette or the commands column, a read-only command went to the engine and its answer was dropped: nothing changed in the window, so the person saw nothing at all, as a made app's overlap check showed. `runCommand` now hands the reply of a command the catalogue marks `readOnly` to `showAnswer`, which opens one dialog, made once and kept, titled with the command, its sentence, and the result written as plain indented lines (`count: 1`, a list numbered), up to 400 lines in a box that scrolls; it opens on the next task so a parameter form closes first and focus returns where it was. A command that changes something is untouched: the document shows its effect. Checked in an app made by `new` with a stand-in read-only command in its scratch copy, under a 4x slower processor and a slow network: typing its name in the palette and Enter opened "Count Notes" with `count: 1`, `first: hello` and the ids; no layout shift without input (screenshot read).

## The status bar says when the engine runs old code, and a question says what will run · 0.9.0 (src/ui/status.ts, src/styles/status.css, src/io/api.ts, src/io/outside-agents.ts)

Every 15 seconds while the engine is connected, and at each reconnect, the status bar reads `/api/health`; when `restart` is true its message says, in the warning colour, that the engine is running older code than is on disk and to restart the app. The sentence stays until the engine runs the new code; a passing notice may cover it for its six seconds and then gives the line back, and an error is never replaced by it. The message is the existing `minmax(0, 1fr)` column, so text arriving there moves nothing.

An outside agent's question now shows the engine's `what` (`run Add Note (note.add)`) and its `lines`, one per argument, through the dock's existing `notes` slot; with neither, the old wording stays. Checked in an app made by `new`, served by its engine under a 4x slower processor: one engine file touched while the page was open brought the sentence within 18 seconds, with no layout shift; a question from the MCP bridge showed "It asked to run Add Note (note.add)." and "text: Call the plumber on Monday" (screenshot read).

## On a Mac the top bar keeps the window buttons' corner free from the first paint · 0.9.0 (index.html, src/app.ts, src/styles/topbar.css, src/styles/tokens.css)

The desktop shell gives the Mac window an overlay title bar with its title hidden, and places the close, minimise and zoom buttons inside the window's top row, 14 pixels from the left. Nothing in the window knew they were there, so they sat on top of the menu button and the app's name, as a made app's first Mac build showed. The page's first script, which already sets the theme before anything paints, now marks the root `data-shell="mac"` when the shell's own script is present (`__TAURI_INTERNALS__`, which the shell adds before the page's scripts run) and the system is a Mac; the top bar then starts `--mac-buttons-w` (78 pixels) from the left, so the space is held at the first paint and nothing moves later.

In a browser, or in the shell on Windows and Linux, which keep their own title bars, nothing changes. With the system title bar gone the window could not be dragged on a Mac, so the top bar and the name carry `data-tauri-drag-region` there (the capability already allows `start-dragging`). Checked in an app made by `new`, built and served by its engine on a lane port, in headless Chrome told it is a Mac (a Mac user agent, `navigator.platform` MacIntel and the shell's marker) and, for comparison, as a plain browser, both under a 4x slower processor and a slow network on a hard reload: the menu button at 78 pixels with the marker and 8 without, three circles drawn where the shell puts the buttons clear of it, and no layout shift in either. Not run on a Mac: no Mac is available here.

## Command stands where Ctrl does, and keys are written in the Mac's own order · 0.7.0 (src/ui/dom.ts, src/ui/commands.ts, src/ui/dock-focus.ts, src/dock-adapter.ts, the harness pack)

The window already mapped `Mod` to Command on a Mac, but by halves: Control held on a Mac and the Super key held elsewhere were ignored, so Ctrl+K on a Mac and Super+Ctrl+K on Linux ran the palette; the key was read from the character typed, which Option changes on a Mac; Option was written "Alt" and the words came in the order Ctrl, Alt, Shift on every system; a held key repeated the command; and inside a dock terminal no window key reached the window on a Mac, where a terminal never sends a Command chord to its program. Written from FormAnything's design in words for its own window, in this template's words. The Mac is decided once, at load, in `ui/dom.ts`: the client hints platform where the browser gives one, else the platform property (Mac, iPhone, iPad, iPod), else the user agent; the desktop shell's system webview on macOS answers through the same rule. `comboOf` reads letters and digits by key code, adds a part no command uses when the other system's modifier is held, and gives nothing for a repeat or while an input method composes. `keyLabel` writes Ctrl, Alt, Shift and the key on Linux and Windows, unchanged, and Option, Shift, Cmd and the key on a Mac (`Shift+Cmd+Z`). `commands.add` refuses the keys the system or text editing owns (Mod+Q, W, H, Alt+H, M, Tab, the backquote, Space, C, V, X, A and Shift+3 to 5), keeping the command without its key and saying so in the console; the template's `Mod+Z` and `Mod+Shift+Z` stay, because the shortcut listener already leaves them to a text field. The dock adapter gives the module its chord test and its label from the same two functions, and on a Mac passes a Cmd chord of a window command without Option or Shift out of a terminal or the dock's chat; elsewhere nothing leaves a terminal but the dock's key, as before. The focus keeper uses the same chord test. Checked in an app made by `new`, its window built and served on 9110, in headless Chrome told it is a Mac (platform MacIntel, client hints macOS, a Mac user agent) and with no override, under 4x CPU and a slow network: as a Mac, Cmd+K opened the palette and Ctrl+K did not, the palette and the top bar read Cmd+K, Cmd+Z and Shift+Cmd+Z, Cmd+J opened and closed the dock with its hide button reading Cmd+J, Cmd+K opened the palette from the dock's chat and from a shell tab while Ctrl+K in the shell did not, Cmd+Z outside a field undid and Ctrl+Z did nothing; with no override, Ctrl+K and Ctrl+J worked, Meta+K did nothing and every label read Ctrl as in 0.6.0. Layout shift without recent input 0 in both runs. Not run: a Mac, its keyboard and the system webview.

## The dock no longer takes the focus the person put on the page · 0.6.0 (src/ui/dock-focus.ts, src/dock-adapter.ts)

With a terminal tab open when the window loads, the family's dock module focuses the terminal once its emulator has loaded, which on a slow computer is a second or more after the page is usable. A person who had already clicked into the note field found their typing going to the shell. The module is not edited, so `ui/dock-focus.ts` keeps the page's focus: the last gesture decides whether the dock was asked for (a pointer press inside the dock or on a control whose command starts with `dock.`, Tab, the dock's own Cmd or Ctrl+J, a key typed inside the dock, or the two dock commands run from the palette, which call `invite`); when focus enters the dock without that, it goes back to the last element focused on the page, or leaves the dock's element when there is none. The consent card and the first-run guide are outside the dock's element and are not held back. Checked in an app made by New and run from FormAnything's Build pane, under 4x CPU and a slow network: with a terminal tab open and the note field clicked at load, the focus stayed in the note field for 16 seconds (before: in the terminal after one second); Cmd or Ctrl+J, the dock's New Terminal, the top bar's dock button and Tab still reached the dock.

## A note that comes back late slides the others down instead of shifting them · 0.6.0 (src/ui/notes-view.ts, src/styles/notes.css)

Undo of a removed note puts it back in its place, and the notes below it move down. When the engine answered within half a second of the key, the browser counted that as caused by the key; when it answered later, it counted a layout shift of about 0.007 with nothing to excuse it. The list now records where each row was before it is patched, and every row that the patch moved is drawn at its old place by a `transform`, then let go two frames later, so it slides to its new place over `--transition-fast` (at once with reduced motion). A row's place in the layout changes in the same frame as before, but what is drawn does not jump, and a change of `transform` is not a layout shift. Checked in an app made by New, run by FormAnything's Build pane on 9174 and 9176, under 4x CPU and a slow network with every `/api` answer held back 1.5 s: add, remove, Ctrl+Z, Clear and Ctrl+Z gave no layout shift (before: 0.007 at the undo), and the same with no delay.

## The notes column keeps its place when the dock at the right comes and goes · 0.6.0 (src/styles/notes.css, src/styles/tokens.css)

With the dock at the right, hiding or showing it changed the width of the notes column, so its right-hand buttons (Clear, Add) jumped by the dock's width in one frame: a layout shift with input of 0.0039 at 1280 by 800 and 0.0013 at 1920 by 1080. FormAnything's window lane found the same fault in its own panes this version. The dock module is never edited, so the column now has a largest width, `--main-max-w` (960 pixels), and sits at the left of the main area: wherever the window leaves that much beside the commands column and an open dock, nothing in it moves when the dock is toggled. On a narrower window the column still narrows, in one frame, since there is no room to keep. Checked in an app made by `new`, served on a lane port, in headless Chrome under a 4x slower processor and a slow network: at 1920 by 1080 hiding and showing the right-hand dock recorded no layout shift at all (screenshot read); at 1280 by 800 one shift with input of 0.0039 on hiding, as before; a full walk (load, reload, notes, palette, dock at the bottom and the right) had layout shift 0 without input and no console error.

## An empty icon until the app has its own · 0.6.0 (index.html, ../docs/NEW_APP.md)

The template carries no icon, since an app's icons are its owner's art, so every page load asked the engine for `/favicon.ico` and the console of every made app opened on a 404. The page now names an empty icon (`<link rel="icon" href="data:,">`), which the browser takes without a request, and `docs/NEW_APP.md` says to replace it with the app's own favicon when it has one. Checked in an app made by `new`, built and served on a lane port, loaded in headless Chrome under a 4x slower processor and a slow network: no request for `/favicon.ico` in the engine's log and no console error.

## The revision in the status bar has its width before it grows · 0.6.0 (src/styles/status.css, src/styles/tokens.css)

The status bar's revision is right-aligned in an `auto` column, so the first change that took it from one digit to two (an undo from revision 9) moved its left edge, a layout shift without input that the walk of a made app measured at 0.000005. The column now holds `--status-rev-w`, 15 characters, which fits "Revision 99999", and the text sits at its right. Checked in an app made by `new`, served on a lane port, in headless Chrome: setting the revision to 9, 10, 100 and 99999 kept its box at the same left edge and width and recorded no layout shift; the strip screenshotted and read.

## The dock at the right is wide enough for its chat bar, and its guide waits for a dialog · 0.6.0 (src/dock-adapter.ts)

At its old 440 pixels the right-hand dock cut its chat bar (mode, Stop, Continue in Claude Code, New Chat) at the window's edge, and the first-run guide could start over an open dialog. The dock module is never edited, so the adapter asks for what an app made from this template already asked for: at least 520 pixels at the right and 560 by default, keeping 640 for the commands column and the notes (a window under 1,160 pixels docks at the bottom), and `firstRun()` answers false while any of the window's dialogs is open. Checked in an app made by `new`, served on a lane port, in headless Chrome at 1280 by 800 under a 4x slower processor and a slow network: the dock moved to the right is 560 pixels with the whole chat bar, screenshot read; the type check passes; layout shift without input 0 across opening, moving and hiding the dock.

## The palette's right column shows its words whole · 0.6.0 (src/styles/palette.css)

A made app's palette cut every row's right column to a few letters ("no...", "Wind...") with room to spare: the column was an `auto` grid track holding an item with `max-width: 40%`, a percentage of the very track it sizes, which the browser settles small. The column is now `minmax(0, max-content)` and the item has no percentage, so the command's name, group and keys show whole and the title takes what is left, still ending in an ellipsis when it must. Checked in an app made by `new`, built and served on a lane port, in headless Chrome at 1280 by 800 under a 4x slower processor and a 400 kbps network with 400 ms latency: every right column whole (its scroll width within its width), the screenshot read; layout shift 0 without input, two shifts of 0.0007 and 0.0003 with input as the palette opened and filtered.

## The Tauri packages follow the shell's crate · 0.6.0 (package.json, package-lock.json, ../NOTICE.md)

The window pinned `@tauri-apps/api` 2.12.4 and `@tauri-apps/cli` 2.11.4 while `src-tauri/Cargo.lock` holds the `tauri` crate 2.12.5, so the command line that bundles the app was one minor line behind the shell it bundles, and the api one patch behind the crate it talks to. Both are now 2.12.5, the crate's own version, exact as every pin. The lock was written by `npm install --save-exact --package-lock-only` in a made app under a scratch folder and carried back by hand: it differs from npm's only in the app's name. `npm ci` there installed it and `npx tauri --version` printed `tauri-cli 2.12.5`. An app made from this template has run these two pins through its own desktop build.

## A hairline space token · 0.2.0 (src/styles/tokens.css, controls.css, panel.css, palette.css)

The focus ring, the panel list and the palette list wrote 2px and 1px as literals, against the rule that spacing comes from tokens. `--space-hair` (2px) joins the spacing scale; the ring uses it with `--line-w` as its offset, and the two lists use it as their gap.

## One name for the engine's port · 0.2.0 (vite.config.ts, ../setup/boot_frontend, ../setup/boot_frontend.bat, the harness skill)

The Vite config read `FORMDEPTH_BACKEND_PORT` while every script and the engine use `FORMDEPTH_PORT`, and `boot_frontend` copied one into the other. The config now reads `FORMDEPTH_PORT` itself, the copy is gone from both boot scripts, and the harness skill names the one variable. The Vite config entry further down speaks of the old name.

## The first page and the scroll bars are written for the starter · 0.2.0 (index.html, src/styles/scrollbars.css)

A provenance review found the page's first style block, its theme script and the scroll bar rules matching FormAnything's GPL-3.0-only window, which this Apache-2.0 template may not take from. Both are written again: the ground colour sits on `:root` for each theme, the script only switches to light when that was the kept choice (the page starts dark), and the scroll bars are thin, on the line colour, with no border literal.

## A parameter's length limit reaches its field · 0.1.0 (src/io/catalogue.ts, src/ui/param-form.ts)

The engine's catalogue gives each parameter as `{name, type, summary, required}` and, for text with a limit, `maxLength`. The reader keeps it and the parameter form sets it on the field, so a person cannot type past what the engine will accept and then read a refusal; a field reused for a parameter without a limit has the attribute removed. The engine still checks, since the command line and agents do not go through this form.

## The dock gains Chat and the outside-agent questions · 0.1.0 (src/dock-adapter.ts)

This replaces two sentences of the adapter entry below. The engine lane did port a Chat service and a consent service, both at FormVis's paths, so the adapter now gives the module three more members, written as FormVis's adapter writes them: `chat` (status, start, send, stop, answer, the three modes, and a subscription that opens the stream socket, hands each JSON message to the module as an event and reports open and close; a status call that fails is `null`, which the module reads as not reachable), `consent` and `storedChoice`, both from `outside-agents.ts`. Chat is the first tab in `tabs().builtin`, as in FormVis, because it is the one a person who has never opened a terminal can use. Without a standing choice the module shows the Outside agents entry in its menu, where the person can allow or block every agent.

## Outside agents are asked in the window, FormVis's way at the starter's size · 0.1.0 (src/io/outside-agents.ts)

The engine lane made outside agents wait for the person (dock contract clause 15) with FormVis's routes, so this is FormVis's `outsideAgents` without its window preferences and legacy keys. A question arrives on the live channel as `consent` with `{id, tool, client, wait}` and becomes the dock's request: "It asked to use cmd note add", the agent's name, deny, once or always (always for this agent, or for every agent when it gave no name), Escape as deny, and the engine's remaining wait as the expiry. `consent_done` (answered elsewhere, timed out, refused because the engine stopped) withdraws it. When the dock subscribes, and whenever the live channel reopens, the module asks `GET /api/mcp/bridge/questions` what is still waiting, shows what is new and withdraws what is gone, which covers a reload of the window. An answer posts `{id, result: {allowed, once}}`; always is `once: false`, which the engine stores as a standing yes for the agent by name. The standing choice (ask, allowed, blocked) is the engine's: read from `GET /api/agents` with its broken seal flag, set with `POST /api/agents/choice`, so FormVis's local fallback for a blocked state is not needed.

## The Chat client uses FormVis's paths, where the engine lane put them · 0.1.0 (src/io/chat-api.ts)

FormCAD has no Chat, so the engine lane ported FormVis's Claude Code service, at FormVis's paths under `/api/agent/claude`: `GET status`, `POST start {mode, fresh}`, `POST send {text}`, `POST stop`, `POST permission {id, allow}`, and the WebSocket `stream` with the key in its query. This client is those six calls and nothing else; the dock module draws the conversation from the events the stream sends (dock contract clause 12). The modes are FormVis's three, ask, auto-edits and plan.

## The live channel carries the engine's other events by name · 0.1.0 (src/io/live.ts)

The engine also uses `/api/live` to tell the window that an outside agent is waiting for an answer (`{"type": "consent", ...}`) and that a question ended (`{"type": "consent_done", ...}`). Rather than a typed method per event, `live.on(type, fn)` hands any message other than `doc` to the modules that asked for that type, as the parsed object; the module checks the fields it needs. `doc` keeps its own typed path because the document store depends on the revision being a number. An event no module asked for is dropped, as before.

## The window ignores its own installed and built folders · 0.1.0 (.gitignore)

`node_modules/` and `dist/` are ignored by a `.gitignore` beside `package.json`, so the window's folder stays clean wherever it is copied: inside FormAnything's `kit/`, where the repository's own ignore list names only its root `frontend/dist/`, and in a new app before its root ignore list exists. The contract checker skips both folders by name; `kit/tools/kit_hashes.py` at 0.1.0 skips only `__pycache__`, so until it learns these two names the folders must be absent when the kit's hash list is written.

## The splash is FormCAD's, with a plain placeholder mark · 0.1.0 (public/splash.html)

The desktop shell opens a small hidden splash window first (contract 4.9) and shows the main window once it has painted. The page is FormCAD's splash: a rounded card, the mark, "Starting FormDepth" and a bar that runs to 92 percent on its own and is finished by `window.formdepthSplashDone()`, which the shell may call just before it closes the splash. The family's apps show their icon here; the owner is drawing the icons and no app may invent or borrow one, so the mark is an inline SVG of a plain rounded square with the letter F in Inter, to be replaced by the app's own icon when it exists. The bar is one flat accent colour rather than FormCAD's four-colour gradient, which belongs to the family's marks. The page is static and self-contained: its colours are the dark theme's tokens written out, because it loads no stylesheet, and it reads the Inter face from `public/fonts` by a relative path so it works from the dev server and from the built folder.

## The dock adapter is FormCAD's, with the starter's words · 0.1.0 (src/dock-adapter.ts, src/main.ts)

The adapter is the only place the dock module meets this app (contract 6.15). It follows FormCAD's `agent-dock.ts` member for member: the dock places itself (`own` placement, kept under `formdepth.agentDock`, 280 pixels high or 440 wide by default), offers a shell, Claude Code, Codex, Cursor and Antigravity, opens each through the terminal client, streams each tab over its WebSocket as JSON `input` and `resize` frames out and text (or a binary `{"type":"exit"}` frame) in, and reads the agent programs' status in one request with the engine's `contract` field dropped. Errors map to the module's kinds from the engine's fixed `code` when it sends one (`refused`, `unreachable`, `not_installed`, `old_engine`, `busy`) and from the HTTP status otherwise, as FormCAD does. The dock's buttons and fields use the window's control classes, its sentences get the app's name, noun and start command, and it repaints its terminal colours when the theme changes. There is no Chat member: FormCAD's engine has no chat service to port, so the module hides Chat (dock contract clause 12 lets an adapter leave it out); an app that adds one gives `chat` here. No consent member either: outside agents reach the starter only through its MCP route. The module mounts before the status bar; the adapter adds `dock.toggle` and `dock.terminal` window commands and a top bar button that lights while the dock is open. `Mod+J` itself belongs to the module, so the window command carries no key, only the label.

## The terminal routes are FormCAD's, path for path · 0.1.0 (src/io/terminal-api.ts)

The engine lane ports FormCAD's terminal and agent services under the same paths, so this client is FormCAD's `io/terminal-api.ts` with the starter's key: `GET /api/terminal` lists the caller's tabs as `{terminals}`, `POST /api/terminal` opens a shell with `{cols, rows}`, `POST /api/terminal/agent` opens an agent program with `{kind, cols, rows}` and an optional `prompt` or `resume`, `POST /api/terminal/{id}/restart` restarts one, `DELETE /api/terminal/{id}` closes one, `GET /api/agents/status` reports the agent programs (and the dock contract version under `contract`), and each tab streams over the WebSocket `/api/terminal/{id}/stream` with the key in its query. Antigravity is listed beside Claude Code, Codex and Cursor because the 2.2 module knows it and FormCAD offers it.

## The dock is themed and placed by one file outside its folder · 0.1.0 (src/styles/dock-tokens.css, index.html)

As in FormVis's `dock-tokens.css` and FormCAD's `agent-dock.css`, the dock module reads only `--dock-*` properties and this file sets every one it needs from the window's tokens, on `:root` and on `.ft-dock`, so the dock follows the theme with nothing written in the module. The sizes the module would otherwise default (control height, icons) are set from the window's control and icon tokens too. Placement: the module writes `data-ft-dock`, `data-ft-dock-side` and `--ft-dock-size` or `--ft-dock-wsize` on `<html>`, and this file turns them into the shell grid's dock row (under the panel and the main area, at most 70 percent of the height) or dock column (beside them, at most 60 percent of the width). The track is zero while the dock is closed, so a closed dock takes no space and opening it resizes the grid rather than covering the notes. `dock.css` and this file are linked last so they win over the shell's rules where they meet.

## The shared dock module 2.2.1, copied byte for byte · 0.1.0 (src/dock/)

The family's agent dock (Terminal, Claude Code, Codex, Cursor, Antigravity, and Chat where an engine offers it) is one module that every Form app carries unchanged, so `src/dock/` is FormVis's folder copied with `cp`: sixteen files, `MANIFEST.json` naming module `dock`, version 2.2.1, and the SHA-256 of the other fifteen. All fifteen were hashed after the copy and match, with none missing and none extra, which is what contract 6.14 checks. The folder is never edited here; the app reaches it only through `src/dock-adapter.ts` and themes it only through `src/styles/dock-tokens.css`, and a new module version is taken by copying the folder again. The owner confirmed on 26 November 2026 that the module may travel in this Apache-2.0 template with attribution. The folder compiles under this window's strict options as it is.

## Thin scrollbars in the theme's line colour · 0.1.0 (src/styles/scrollbars.css)

FormCAD hides every scrollbar; the starter keeps them, thin and in `--line-2`, because its lists (the notes, the panel, the menu) are the kind a person scrolls with a mouse and should see the end of. Both the standard properties and the WebKit pseudo-elements are set, since the desktop shell renders with WebKit on two of its three systems. `transparent` is a colour keyword, not a raw colour, and every visible colour comes from the tokens.

## The status bar says whether the engine is there, and the last thing worth saying · 0.1.0 (src/ui/status.ts, src/styles/status.css)

Four cells in a fixed grid: the live channel's state as a dot and a sentence (connecting, connected, not reachable), the latest notice, the document's revision and the app's name and version from `version.ts`. Every cell is created at mount and only its text or a data attribute changes, so a stream of revisions repaints one cell. A notice clears itself after six seconds unless it is an error; an error stays until the next notice or until the engine is reached again, so a person who looked away still sees why their note did not appear. The message cell is a polite live region so a screen reader hears refusals too. The dock places its own controls before this bar.

## A restarted engine may repeat a revision number · 0.1.0 (src/ui/doc-store.ts)

The store first skipped any fetched document whose revision equalled the one shown. An engine that restarts counts revisions from the start again, so after a restart and three edits it can report the same number the window last saw for a different list, and the window would keep showing the old notes. The store now compares the notes themselves (texts by id, removals and order) and skips only when the revision and all of those match; listeners are still called only on a real difference.

## The notes view patches only the rows that changed · 0.1.0 (src/ui/notes-view.ts, src/styles/notes.css)

The main area is the starter's one document: a head with the title, the count and Clear, a field to add a note, and the list. All of it is written once at mount. When the document store reports a revision, `patchList` keeps every row by note id: a new id gets a new row, a removed id loses its row, and the text of a row is written only when the store named that id as changed, so a note added by an agent does not touch the other rows, and a person's text selection in an untouched row survives. The count, the empty line and the Clear button are compare-before-write. Add sends `note.add {text}`, the cross on a row sends `note.remove {id}`, Clear sends `note.clear`; the window shows the result only when the revision comes back (`run.ts`). The field is emptied only if the engine accepted the note and the person has not typed something else meanwhile. The remove button appears on hover and on keyboard focus so it is reachable without a mouse. Note text keeps its line breaks and wraps long words.

## The left panel shows the catalogue as a list a person can click · 0.1.0 (src/ui/side-panel.ts, src/styles/panel.css)

The starter's left panel is the third reader of the catalogue, beside the palette and the menu: every engine command with its title, its name in the monospace face and its sentence as the tooltip, run with one click (or its parameter form). It makes the loop of contract 5.1 visible in the first window an author sees: add a command to the engine, restart it, and it appears here. An app replaces this panel with its own (a layers list, a file tree) by changing this one module. Rows are patched by command name; until the engine answers, one line says the panel is waiting.

## The menu is made from the same two lists as the palette · 0.1.0 (src/ui/menu.ts, src/styles/menu.css)

One menu under the menu button, in two groups: the engine's catalogue, then the window's commands with their keys. Both groups are patched with `patchList` from the catalogue and the window registry, so the menu cannot list a command the palette does not, and a command the engine adds shows in both. A catalogue command that takes parameters ends in three dots and opens the parameter form. The menu's nodes are created once inside the shell's markup and shown by `hidden`; it closes on Escape (focus back to the button), on a click outside, and after a choice. Arrow keys move between items. It asks the engine for the catalogue again each time it opens. FormCAD builds a menu bar from a hand-written `menu-spec.ts`; the starter has no such spec because the catalogue is the spec (contract 5.1).

## The top bar holds the menu, the name and four tools · 0.1.0 (src/ui/topbar.ts, src/styles/topbar.css)

Left to right: the menu button, the app's name, then undo, redo, search and the theme switch. The module registers the window commands behind those buttons (`palette.open` on `Mod+K`, `edit.undo` on `Mod+Z`, `edit.redo` on `Mod+Shift+Z`) and draws each button from its command, so a button's tooltip always names the same title and key the palette shows. The buttons carry `data-cmd`, so the shell's one click handler runs them. The theme button shows the theme it switches to (the sun in the dark theme) and is the only node the module changes after mount. The palette is built on first use, not at start. The top bar sits on the chrome layer so the menu that hangs from it covers the panels below.

## index.html decides the theme, then loads the styles, then the code · 0.1.0 (index.html, src/main.ts)

The order in the head is the zero flash law written out. A small inline style paints the page background in the chosen theme's colour and keeps `#app` hidden; the inline script sets `data-theme` from local storage (contract 4.8 asks for it before the module script); the stylesheets are plain links, which block the first paint until they load, so no node is ever painted unstyled; the module script comes last. The two background colours in the inline style repeat `--bg-primary` of each theme because the tokens file has not loaded when that rule is needed; they are the only colours outside the tokens file and they are not under `src/`. `#overlay-root` is a sibling of `#app` so dialogs and menus never sit inside the grid. `main.ts` imports `app.ts` and then each feature module, whose import is how it registers itself, and calls `startApp`. Checked with `npm run build`: the built page keeps the inline script before the module script.

## The theme is one attribute on <html>, chosen before the first paint · 0.1.0 (src/ui/themes.ts)

The choice is `dark` or `light`, kept in local storage under `formdepth.theme`. `index.html` reads it in an inline script before any stylesheet or module loads and sets `data-theme` on `<html>`, so the first paint is already in the right theme (contract 4.8); `themes.ts` changes the same attribute later and tells its listeners, which is how the dock repaints its terminal colours. FormCAD's thirty named profiles, accent picker and intensity are left out: a starter carries the mechanism, and an app adds profiles as further `[data-theme]` blocks in the tokens file. The window command `theme.toggle` switches between the two.

## app.ts mounts the shell once and lets features find it · 0.1.0 (src/app.ts)

The composition root, after FormCAD's. `startApp` writes the shell's markup into `#app` once (it refuses a second time, so nothing can rebuild it), collects the hosts each feature fills (the menu, the top bar's tools, the left panel, the main area, the status bar), then calls every `onShellMounted` hook a feature module registered when `main.ts` imported it. A feature is therefore one module and one import line; `app.ts` does not know the features (contract 4.12). After the hooks it starts the engine side: the catalogue, the document store and the live channel, and fetches the catalogue again whenever the channel reopens, because a restarted engine may have new commands. Clicks on any `[data-cmd]` button run that window command, and window keys run from one listener that stands aside while a dialog is open, ignores plain keys while a field has focus, and leaves `Mod+Z` inside a field to the field's own undo. `#app` stays hidden until the fonts are ready or 2.5 seconds pass, then `revealApp` shows the finished window in one paint.

## The shell is one grid whose tracks never change shape · 0.1.0 (src/styles/shell.css)

Four rows (top bar, the work area, the dock, the status bar) and three columns (left panel, main area, a right dock), each sized from a token or a custom property, so the layout is known before any script runs and nothing a script does later can push a region sideways: filling the panel, the notes or the status line writes inside a box whose size is already fixed. The dock's row and column are `--ui-dock-h` and `--ui-dock-w`, zero until the dock is open; `dock-tokens.css` sets them from the dock module's own attributes, the way FormCAD's `agent-dock.css` does. Below 720 pixels the left panel's track closes and the panel is hidden rather than squeezed. The window is not selectable as text except inside fields and notes, as in the other Form apps.

## The palette lists the engine's catalogue first, then the window's own commands · 0.1.0 (src/ui/command-palette.ts, src/styles/palette.css)

FormCAD's palette, with its fuzzy scorer copied unchanged in substance (word starts and camel humps score higher, gaps cost, long titles cost a little) and made safe for `noUncheckedIndexedAccess`. It searches each catalogue command by title and by name, and each window command by title and group, puts recently run ones first while the query is empty, and runs the choice through `invoke`, so a command with parameters opens its form. The twelve result rows are built once and filled in place; the list keeps the height of twelve rows whatever the count, so typing never moves the dialog. The palette asks the engine for the catalogue again each time it opens and repaints if the answer changed while it is open, so a command added to a running engine shows without a reload. Opened with `Mod+K`.

## Every change is a request; the window waits for the revision · 0.1.0 (src/ui/run.ts)

`runCommand(name, params)` posts `{name, params}` to `/api/commands/run`; `undo` and `redo` post to `/api/undo` and `/api/redo`. None of them changes what the window shows. The engine applies the change, bumps the document's revision and says so on the live channel, and the document store fetches and the view patches. One path for every change means a note added from the window, from the command line or by an agent through MCP arrives the same way, and the window can never show a change the engine refused. A refusal goes to the status bar in the engine's words. `invoke(cmd)` is what the palette, the menu and the left panel call: it runs a command with no parameters at once and opens the parameter form otherwise.

## A command with parameters asks for them in a form made from the catalogue · 0.1.0 (src/ui/param-form.ts)

The palette and the menu can run any command in the catalogue, including ones the window has no special view for, so a command that takes parameters opens one form whose fields are read from its `params`: the name as the label, the summary under it, a number field for numeric types and a text field otherwise, `required` when the catalogue says so. Field rows are kept and reused, more are added only when a command needs more than any before it, and the unused ones are hidden; the form is not rebuilt per command. Empty optional fields are left out of the request so the engine applies its own defaults. The form closes only when the engine accepted the command; a refusal leaves the typed values in place and the engine's sentence in the status bar.

## Five control classes, and the dock borrows them · 0.1.0 (src/styles/controls.css)

`ui-btn`, `ui-btn-primary`, `ui-icon-btn`, `ui-input` and `ui-note` are every control the starter draws, sized by the control tokens and coloured by the theme tokens. They are also the classes the dock adapter hands the shared dock module (`classes` in its adapter), so the dock's buttons and fields look like the window's without the module knowing any of this app's names. `ui-icon` sizes every inline icon from `--icon`. Focus is drawn with the accent line on `:focus-visible` only, so a click does not leave a ring and a key press always does.

## Messages go through one notice channel to the status bar · 0.1.0 (src/ui/notice.ts)

Any module can say one sentence to the person (`notice(text, tone)`) without knowing where it is shown; the status bar listens and shows the latest. An engine refusal is shown in the engine's own words, because the engine knows why it said no. The starter has no toast stack: one line in a bar that is always there cannot push the layout, and a template should not carry a second way to say the same thing.

## One dialog frame, built once and shown by the hidden attribute · 0.1.0 (src/ui/dialogs.ts, src/styles/dialogs.css)

A smaller form of FormCAD's `Dialog`: a scrim, a frame with a head, a body and a foot, a close button, Escape and a click on the scrim to close, and focus given back to where it was. Each dialog builds its nodes once, hidden, in `#overlay-root`, and opening or closing it flips `hidden`; nothing is rebuilt, so opening the palette twice shows the same nodes. FormCAD's dragging, remembered positions and translation hooks are left out because the starter has two dialogs and no languages. Keys pressed inside a dialog stop at its scrim, so the window's shortcuts do not fire while someone types in one. `anyDialogOpen()` lets the shortcut handler stand aside too.

## Window commands are a short second list, for what only the window can do · 0.1.0 (src/ui/commands.ts)

Opening the palette, switching the theme, showing the dock, undo and redo are not work on the document, so they are not in the engine's catalogue; they are registered here by the module that owns them, with a title, a sentence, an icon, a group and an optional key. The palette and the menu list them after the engine's commands, so a person finds both in one place. Keys are written `Mod+K`, `Mod+Shift+Z`, where `Mod` is Command on a Mac and Control elsewhere, and are shown that way. A module that registers an id already taken replaces it, so an app can change a starter command without editing this file.

## The document store mirrors the engine and names what changed · 0.1.0 (src/ui/doc-store.ts)

The starter's one document is a list of notes the engine owns; the window keeps a copy only to know what to repaint. The store fetches `GET /api/doc` at start, whenever the live channel reports a revision other than the one shown, and whenever the channel reopens (a restarted engine may have a different document and sends nothing until the next change). It compares the new notes with the old by id and tells its listeners which ids are new or edited and which left, so the view patches those rows and leaves the rest alone. Fetches never overlap: a revision that arrives during a fetch sets a flag and the store fetches once more when the first one lands, so a burst of edits from an agent costs at most two requests. Nothing in the window writes to the store; every change goes to the engine as a command and comes back as a revision.

## The window keeps no command list of its own: it reads the engine's · 0.1.0 (src/io/catalogue.ts)

Contract 5.1 asks for one catalogue that the palette, the MCP tools, the command line and the skills are all made from. In the starter it lives in the engine, so the window asks `GET /api/commands` and builds its palette, its menu and its left panel from the answer; adding a command to the engine adds it to all three with no change here. Each entry is `{name, title, summary, params}`. The reader is lenient about two things another lane decides: the answer may be the list itself or `{"commands": [...]}`, and `params` may be a list of names, a list of `{name, type, summary}` objects, a name to type or object map, or a JSON Schema object with `properties` and `required`; all of them become one list of `{name, type, summary, required}`. A `read_only` flag is kept when the engine sends one. Listeners are told only when the list really changed, so a refresh that finds the same catalogue repaints nothing.

## The live channel is one WebSocket that says only which revision is current · 0.1.0 (src/io/live.ts)

After FormCAD's events client, cut down to the one event the starter has. The window opens `/api/live` as a WebSocket with the key in its query and listens for `{"type":"doc","revision":n}`; anything else is ignored, so an engine that adds events later breaks nothing here. The event carries no notes on purpose: the window fetches the document when the revision is newer than the one it shows, so a missed message costs nothing and a burst of changes costs one fetch. A dropped socket reconnects after 0.5 seconds, doubling up to 10 seconds with a quarter of jitter, so a restarted engine is found again without a reload and several windows do not knock at once. The link state (`connecting`, `open`, `closed`) feeds the status bar.

## One fetch wrapper carries the window key to every route · 0.1.0 (src/io/api.ts)

After FormCAD's `io/api.ts`. The engine refuses a write without the window key (contract 4.14), so `call` sends `X-FormDepth-Token` on every request, reads and writes alike, and `socketUrl` puts the same key in the `token` query of a WebSocket address, because a browser cannot set headers on a socket. The key is found in this order: `window.__FORMDEPTH_TOKEN` (set by the desktop shell before the page loads, then deleted so no other script reads it), the `formdepth-token` meta tag the dev server writes, and the copy kept in session storage, which survives a reload of the same tab. A failed request becomes an `ApiError` with the HTTP status, the engine's sentence (FastAPI's `detail`, or `message`) and its fixed `code` when it gives one, which the dock adapter maps to the dock's error kinds. Every request gives up after 30 seconds with its own sentence. The routes are the starter's whole surface: health, the command catalogue, the notes document, running a command by name, undo and redo.

## The DOM helpers only write when the value changes · 0.1.0 (src/ui/dom.ts)

A subset of FormCAD's `ui/dom.ts`. Every setter compares before it writes, so a refresh that changes nothing touches no node and the browser has nothing to repaint; this is how the window keeps the zero flash law while the engine pushes revisions at it. `patchList` matches children by `data-key`, updates the ones it finds in place, creates only the new ones, moves nodes only when the order changed and removes the ones that left; it skips leading children without a key, so a list may keep a fixed header or an empty-state line as its first child. `revealApp` adds `app-ready` to the body two frames after it is called and, inside the desktop shell, then tells the shell through `app_ready` that the main window may be shown and the splash closed.

## Icons are a dozen inline strokes in src/ui/icons.ts · 0.1.0 (src/ui/icons.ts)

The module sits where contract 4.10 says an app's icon module should be, and where FormCAD keeps its own, rather than at `src/icons.ts`. Each icon is a 24 unit stroke path drawn with `currentColor`, so it takes the colour of the text around it in either theme. Twelve of the fourteen paths are FormCAD's (menu, search, undo, redo, add, delete, the eraser used for clear, close, sun, moon, terminal, info); `command` and `note` were drawn for the starter. `icon(name)` returns a span with the class `ui-icon` and no inline size: the size comes from `--icon` in the tokens, and a control that wants another size sets it in CSS. An unknown name draws `info` instead of nothing, so a typo shows in the window rather than leaving a hole.

## The fonts are served from public/, not from node_modules · 0.1.0 (public/fonts, src/styles/fonts.css)

FormCAD imports the Fontsource CSS and preloads `/node_modules/@fontsource/...` paths from `index.html`; those paths exist only under the dev server, so the built window preloads nothing. The template copies the five Latin files it uses (Inter 400, 500 and 600, JetBrains Mono 400 and 700) and each family's OFL-1.1 licence from the pinned Fontsource packages into `public/fonts/`, declares them in `fonts.css`, and preloads the same URLs in dev and in the build. `font-display: block` because the window stays hidden until its fonts settle (or 2.5 seconds pass), so a fallback face would never be seen and a swap would only be a reflow. Other scripts fall back to the system face. The two Fontsource packages stay pinned as the source the files are refreshed from.

## One tokens file, dark first, light by attribute · 0.1.0 (src/styles/tokens.css)

Every colour, space, size, radius, type size and layer the window uses is a custom property here, so the rest of the CSS writes no raw colour (contract 4.16) and no numeric `z-index` (4.7). The dark palette is FormCAD's Studio profile and sits on `:root` itself, so the window is dark when no theme was chosen at all; the light theme overrides only the colours, under `:root[data-theme="light"]`, and the mixed tokens (`--accent-line`, `--surface-raised` and so on) follow because they are written as `color-mix()` of the base tokens. Sizes and layers sit in a third block because a theme never changes them. The layer scale is short on purpose: base, raised, chrome, menu, modal, toast and overlay, with `--z-raised` and `--z-overlay` the two the shared dock asks for. An app that needs a new layer adds a step here between two existing ones and nowhere else.

## Vite on 5294 and 5295, the engine on 8294 behind one proxy · 0.1.0 (vite.config.ts)

Written after FormCAD's config. The window serves on 5294 and its preview on 5295, both with `host: false` and `strictPort: true`, so the dev server never listens beyond this computer and never drifts to another port when one is taken (contract 4.4 reads exactly these keys). `/api` and its WebSockets go to the engine on `127.0.0.1:8294`, or the port in `FORMDEPTH_BACKEND_PORT`. The proxy reads the engine's window key from `session.token` in the data folder (`FORMDEPTH_DATA_DIR`, else the system's application data folder under `FormDepth`) on every request and stamps it as `X-FormDepth-Token`; in dev it also puts the key into a `formdepth-token` meta tag so the window's own WebSockets can pass it. The key is read per request because the engine writes a new one each time it starts. The build keeps one entry, `index.html`: the splash is a static page in `public/`.

## A strict compiler from the first commit · 0.1.0 (tsconfig.json)

The options are FormCAD's (ES2022, bundler resolution, `strict`, `isolatedModules`, no emit, `vite/client` types) plus four the shared dock module is already compiled with before each of its versions is cut: `noImplicitReturns`, `noImplicitOverride`, `noUnusedLocals` and `noUnusedParameters`. A new app starts small, so it is cheapest to start strict; the dock folder passes them unchanged, so turning them on costs the template nothing.

## The window's dependencies are FormCAD's, minus everything about CAD · 0.1.0 (package.json, package-lock.json)

The template pins the eight packages the brief names at the versions FormCAD 0.31.0 pins: Vite 8.3.5, TypeScript 7.0.2, the Tauri 2 API 2.12.4 and command line 2.11.4, Inter and JetBrains Mono 5.3.0 from Fontsource, and xterm 6.0.0 with its fit addon 0.11.0, which the shared dock's terminal needs. Nothing else: no test runner (the family writes no tests until the owner asks), no dialog plugin (the starter opens no files), no icon library. The lock file was written by `npm install` with Node 22. Every installed package is MIT, ISC, BSD, 0BSD, Apache-2.0 or OFL-1.1 for the fonts, except `lightningcss`, which Vite pulls in as its CSS minifier: it is MPL-2.0, used unedited at build time and never shipped in the window.
