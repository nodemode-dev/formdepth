//! The main window's frame and menus (contract C4). Linux and Windows: no system decorations, and the page draws
//! FormDepth's own titlebar with the menu bar inside it; on Linux "Use the Desktop's Titlebar" (titlebar.json in the
//! config folder) is read here, before the window is built, and turns the system's titlebar back on, with the menu bar
//! in a row of its own under it. macOS keeps its window and traffic lights, and every menu lives in the global menu
//! bar, built from the same command list the page's menus use: the page sends that list with `menu_set`, and a chosen
//! item comes back to the page as the command's id.

use std::path::PathBuf;

use serde::Deserialize;
use tauri::{AppHandle, Manager, Runtime};

const FILE: &str = "titlebar.json";

fn file<R: Runtime>(app: &AppHandle<R>) -> Option<PathBuf> {
    app.path().app_config_dir().ok().map(|dir| dir.join(FILE))
}

/// Linux only: the person chose the desktop's own titlebar, read when the main window is built.
pub fn desktop_titlebar<R: Runtime>(app: &AppHandle<R>) -> bool {
    cfg!(target_os = "linux")
        && file(app)
            .and_then(|path| std::fs::read_to_string(path).ok())
            .and_then(|text| serde_json::from_str::<serde_json::Value>(&text).ok())
            .and_then(|value| value.get("desktop").and_then(|on| on.as_bool()))
            .unwrap_or(false)
}

pub fn decorated<R: Runtime>(app: &AppHandle<R>) -> bool {
    cfg!(target_os = "macos") || desktop_titlebar(app)
}

pub fn mode<R: Runtime>(app: &AppHandle<R>) -> &'static str {
    if cfg!(target_os = "macos") {
        "mac"
    } else if desktop_titlebar(app) {
        "row"
    } else {
        "own"
    }
}

#[tauri::command]
pub fn titlebar_get<R: Runtime>(app: AppHandle<R>) -> serde_json::Value {
    serde_json::json!({ "mode": mode(&app), "desktop": desktop_titlebar(&app), "setting": cfg!(target_os = "linux") })
}

#[tauri::command]
pub fn titlebar_set<R: Runtime>(app: AppHandle<R>, desktop: bool) -> Result<serde_json::Value, String> {
    if !cfg!(target_os = "linux") {
        return Ok(titlebar_get(app));
    }
    let path = file(&app).ok_or_else(|| "FormDepth cannot tell where its settings folder is.".to_string())?;
    if let Some(dir) = path.parent() {
        std::fs::create_dir_all(dir).map_err(|e| e.to_string())?;
    }
    std::fs::write(&path, format!("{{\"desktop\":{desktop}}}\n")).map_err(|e| e.to_string())?;
    if let Some(window) = app.get_webview_window("main") {
        window.set_decorations(desktop).map_err(|e| e.to_string())?;
    }
    Ok(titlebar_get(app))
}

#[derive(Deserialize)]
#[cfg_attr(not(target_os = "macos"), allow(dead_code))]
pub struct Item {
    #[serde(default)]
    id: String,
    #[serde(default)]
    label: String,
    #[serde(default)]
    accel: Option<String>,
    #[serde(default = "yes")]
    enabled: bool,
    #[serde(default)]
    native: Option<String>,
}

#[derive(Deserialize)]
#[cfg_attr(not(target_os = "macos"), allow(dead_code))]
pub struct Menu {
    id: String,
    label: String,
    items: Vec<Item>,
}

fn yes() -> bool {
    true
}

const PREFIX: &str = "cmd:";

#[cfg(target_os = "macos")]
fn native<R: Runtime>(app: &AppHandle<R>, kind: &str) -> tauri::Result<Option<tauri::menu::PredefinedMenuItem<R>>> {
    use tauri::menu::{AboutMetadataBuilder, PredefinedMenuItem};
    let item = match kind {
        "separator" => PredefinedMenuItem::separator(app)?,
        "about" => {
            let about = AboutMetadataBuilder::new()
                .name(Some("FormDepth"))
                .version(Some(env!("CARGO_PKG_VERSION")))
                .comments(Some("Depth maps, masks and 3D from pictures and video, made on your own computer."))
                .build();
            PredefinedMenuItem::about(app, None, Some(about))?
        }
        "services" => PredefinedMenuItem::services(app, None)?,
        "hide" => PredefinedMenuItem::hide(app, None)?,
        "hide_others" => PredefinedMenuItem::hide_others(app, None)?,
        "show_all" => PredefinedMenuItem::show_all(app, None)?,
        "quit" => PredefinedMenuItem::quit(app, None)?,
        "undo" => PredefinedMenuItem::undo(app, None)?,
        "redo" => PredefinedMenuItem::redo(app, None)?,
        "cut" => PredefinedMenuItem::cut(app, None)?,
        "copy" => PredefinedMenuItem::copy(app, None)?,
        "paste" => PredefinedMenuItem::paste(app, None)?,
        "select_all" => PredefinedMenuItem::select_all(app, None)?,
        "minimize" => PredefinedMenuItem::minimize(app, None)?,
        "zoom" => PredefinedMenuItem::maximize(app, Some("Zoom"))?,
        "fullscreen" => PredefinedMenuItem::fullscreen(app, None)?,
        "close_window" => PredefinedMenuItem::close_window(app, None)?,
        _ => return Ok(None),
    };
    Ok(Some(item))
}

#[cfg(target_os = "macos")]
fn build<R: Runtime>(app: &AppHandle<R>, menus: &[Menu]) -> tauri::Result<tauri::menu::Menu<R>> {
    use tauri::menu::{MenuBuilder, MenuItem, SubmenuBuilder};
    let mut bar = MenuBuilder::new(app);
    for menu in menus {
        let mut sub = SubmenuBuilder::new(app, if menu.id == "app" { "FormDepth" } else { menu.label.as_str() });
        for item in &menu.items {
            if let Some(kind) = item.native.as_deref() {
                if let Some(predefined) = native(app, kind)? {
                    sub = sub.item(&predefined);
                }
                continue;
            }
            if item.id.is_empty() || !item.id.chars().all(|c| c.is_ascii_alphanumeric() || matches!(c, '.' | '_' | '-')) {
                continue;
            }
            let id = format!("{PREFIX}{}", item.id);
            let built = match MenuItem::with_id(app, id.as_str(), item.label.as_str(), item.enabled, item.accel.as_deref()) {
                Ok(made) => made,
                Err(_) => MenuItem::with_id(app, id.as_str(), item.label.as_str(), item.enabled, None::<&str>)?,
            };
            sub = sub.item(&built);
        }
        let sub = sub.build()?;
        if menu.id == "window" {
            sub.set_as_windows_menu_for_nsapp()?;
        }
        bar = bar.item(&sub);
    }
    bar.build()
}

/// The page's command list, as menus, for the macOS global menu bar. Elsewhere the page draws its own menus and this
/// does nothing. If building fails the menu bar keeps what it had; no menu is ever drawn in the window on macOS.
#[tauri::command]
pub fn menu_set<R: Runtime>(app: AppHandle<R>, menus: Vec<Menu>) -> Result<(), String> {
    #[cfg(target_os = "macos")]
    {
        let built = build(&app, &menus).map_err(|e| e.to_string())?;
        app.set_menu(built).map_err(|e| e.to_string())?;
    }
    #[cfg(not(target_os = "macos"))]
    let _ = (app, menus);
    Ok(())
}

/// A chosen item of the global menu bar goes to the page as its command id.
pub fn chosen<R: Runtime>(app: &AppHandle<R>, id: &str) {
    let Some(command) = id.strip_prefix(PREFIX) else { return };
    if !command.chars().all(|c| c.is_ascii_alphanumeric() || matches!(c, '.' | '_' | '-')) {
        return;
    }
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.eval(format!("window.__formdepthMenu && window.__formdepthMenu({})", serde_json::Value::from(command)));
    }
}
