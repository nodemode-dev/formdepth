# Desktop Shell

The desktop app is a Tauri 2 shell in `src-tauri/` around the built window, with the engine frozen by PyInstaller and carried as a resource. The shell starts the engine, waits for it, shows the window without a white flash, draws or hands over the titlebar and menus, and stops the engine on exit.

## Layout

| Path | What lives there |
| --- | --- |
| `src-tauri/src/main.rs` | start-up: the engine, the window, plugins, the commands the page calls |
| `src-tauri/src/packaged.rs` | finding and starting the frozen engine in a packaged app |
| `src-tauri/src/titlebar.rs` | the window frame (own titlebar on Linux and Windows, overlay on macOS), the Linux desktop-titlebar choice, the macOS menu bar (`titlebar_get`, `titlebar_set`, `menu_set`) |
| `src-tauri/src/traffic_lights.rs` | macOS window buttons centred in the 40 pixel top bar |
| `src-tauri/src/ui_scale.rs` | interface size as the web view's page zoom (the family's module) |
| `src-tauri/src/window_state.rs`, `src-tauri/src/reveal.rs` | window size and place; showing the window once the page is ready |
| `src-tauri/src/desktop_entry.rs` | the AppImage's applications-menu entry (the family's module) |
| `src-tauri/src/system_wayland.rs` | the AppImage uses the system's Wayland libraries |
| `src-tauri/src/win_job.rs` | Windows: the engine ends with the app |
| `src-tauri/windows/hooks.nsh` | the Windows installer ends a running engine before replacing files |
| `src-tauri/tauri.conf.json` | identifier `ai.nodemode.formdepth`, the version formcompiler reads, the `engine` resource |
| `src-tauri/capabilities/default.json` | what the page may call |
| `setup/freeze_backend`, `backend/freeze_hooks/` | freezing the engine into the shell's engine folder |
| `setup/desktop_dev`, `setup/desktop_build`, `build_app` | running and bundling |

## How it works

`./formdepth freeze` runs PyInstaller (onedir) on `backend/formdepth_engine.py`, packing the ONNX tier, the docs the window shows, the vendored model code as data, MoGe-2's stand-ins and the Blender add-on, and leaving PyTorch out by name. `./formdepth desktop build` bundles it with the built window. At start the shell runs the frozen engine; if the engine refuses to start it prints one `formdepth-start-error:` line, and the shell shows that sentence instead of a generic failure.

On Linux and Windows the window has no system decorations, so the page draws FormDepth's titlebar; on Linux "Use the desktop's titlebar" is read by the shell before the window is built. On macOS the overlay titlebar and traffic lights stay, and the menus go to the system menu bar only.

## The contract

1. The frozen engine's `--selfcheck` must fail when the ONNX tier is missing, so a broken build stops at the freeze.
2. The family's modules (`ui_scale.rs`, `desktop_entry.rs`, `system_wayland.rs`) are copied unchanged.
3. On macOS never draw a menu in the window.
4. The only signing step here is `setup/freeze_backend` signing the frozen engine with `APPLE_SIGNING_IDENTITY` when formcompiler sets it; everything else is formcompiler's.

## Gotchas

- Wayland: an AppImage carrying its own `libwayland-client` crashed WebKitGTK with `EGL_BAD_PARAMETER`; `system_wayland.rs` restarts it on the system's libraries.
- Windows: an installer run over a running FormDepth stopped with a file error until `hooks.nsh` ended the engine first (v0.9.0).
- Windows: `formdepth.bat freeze` once passed two data folders as one argument (fixed in v0.10.0).
- Only Linux has been built and run by the project itself (AppImage under Xvfb at v0.8.0); macOS and Windows installers are formcompiler's and unchecked here.

## Related

[[Architecture]] · [[Window]] · [[Releasing]]
