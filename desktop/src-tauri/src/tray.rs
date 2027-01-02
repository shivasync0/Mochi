use std::sync::Mutex;
use tauri::{
    AppHandle, Emitter, Manager,
    menu::{MenuBuilder, SubmenuBuilder},
    tray::TrayIconBuilder,
};
use tauri_plugin_global_shortcut::{GlobalShortcutExt, ShortcutState};

#[derive(Default)]
pub struct Hotkey(Mutex<String>);

#[tauri::command]
pub fn show_pet(app: AppHandle) {
    visibility(&app, Some(true))
}
fn visibility(app: &AppHandle, show: Option<bool>) {
    if let Some(win) = app.get_webview_window("main") {
        let show = show.unwrap_or_else(|| !win.is_visible().unwrap_or(true));
        let result = if show { win.show() } else { win.hide() };
        if result.is_ok() {
            if !show && let Some(layer) = app.get_webview_window("scenery") {
                let _ = layer.hide();
            }
            let _ = win.emit("mochi-visibility", show);
        }
    }
}
pub fn setup(app: &mut tauri::App) -> tauri::Result<()> {
    let menu = MenuBuilder::new(app)
        .text("visibility", "Hide / show")
        .text("quit", "Quit Mochi")
        .build()?;
    TrayIconBuilder::with_id("mochi")
        .icon(app.default_window_icon().expect("Mochi icon").clone())
        .tooltip(format!("Mochi {}", app.package_info().version))
        .menu(&menu)
        .show_menu_on_left_click(true)
        .on_menu_event(|app, event| match event.id.as_ref() {
            "quit" => app.exit(0),
            "visibility" => visibility(app, None),
            id => {
                if matches!(id, "chooser" | "play") {
                    visibility(app, Some(true));
                }
                let _ = app.emit("mochi-menu", id.to_owned());
            }
        })
        .build(app)?;
    Ok(())
}
#[derive(serde::Deserialize)]
pub struct Panel {
    screens: Vec<String>,
    bookmark: String,
    update: String,
    chooser: bool,
    timer: bool,
    working: bool,
    locked: bool,
    parked: bool,
    visible: bool,
    hotkey: String,
    sharing: bool,
}
#[tauri::command]
pub async fn desktop_menu(app: AppHandle, panel: Panel) -> Result<(), String> {
    let key = match panel.hotkey.as_str() {
        "Ctrl+Alt+H" => "Ctrl+Alt+H",
        "Ctrl+Shift+F12" => "Ctrl+Shift+F12",
        _ => "",
    };
    let available = {
        let state = app.state::<Hotkey>();
        let mut old = state.0.lock().map_err(|_| "Shortcut unavailable")?;
        if *old != key {
            if !old.is_empty() {
                let _ = app.global_shortcut().unregister(old.as_str());
                old.clear();
            }
            if !key.is_empty()
                && app
                    .global_shortcut()
                    .on_shortcut(key, |app, _, event| {
                        if event.state == ShortcutState::Pressed {
                            visibility(app, None);
                        }
                    })
                    .is_ok()
            {
                *old = key.to_owned();
            }
        }
        *old == key
    };
    let shortcut = SubmenuBuilder::new(
        &app,
        if available {
            "Hide shortcut"
        } else {
            "Shortcut busy — choose another"
        },
    )
    .text("key-h", "Ctrl + Alt + H")
    .text("key-f12", "Ctrl + Shift + F12")
    .text("key-off", "Disable shortcut")
    .build()
    .map_err(|e| e.to_string())?;
    let label = if panel.visible {
        "Hide Mochi"
    } else {
        "Show Mochi"
    };
    let mut menu = MenuBuilder::new(&app).text(
        "visibility",
        if available && !key.is_empty() {
            format!("{label}    {key}")
        } else {
            label.to_string()
        },
    );
    if !panel.timer && !panel.sharing {
        menu = menu.text("play", "Play with your pet…");
    }
    menu = menu.text(
        "sharing",
        if panel.sharing {
            "End screen sharing mode"
        } else {
            "Screen sharing mode · quiet"
        },
    );
    if !panel.chooser {
        menu = menu
            .text(
                "focus",
                if panel.timer {
                    "End focus / break"
                } else {
                    "Start focus · 25 min"
                },
            )
            .text(
                "lock",
                if panel.locked {
                    "Unlock pet clicks"
                } else {
                    "Pass all clicks through"
                },
            )
            .text(
                "park",
                if panel.parked {
                    "Allow roaming"
                } else {
                    "Stay here"
                },
            );
        let choices = [
            ("page", "Review the last page"),
            ("problem", "Try one problem"),
            ("test", "Run the test"),
            ("fix", "Check the fix"),
        ];
        if let Some((_, text)) = choices
            .iter()
            .find(|(id, _)| !panel.working && *id == panel.bookmark)
        {
            menu = menu.text("resume", format!("Resume · {text}  (25 min)"));
        }
        let mut marks = SubmenuBuilder::new(&app, "Task bookmark");
        for (id, text) in choices {
            let label = if id == panel.bookmark {
                format!("✓ {text}")
            } else {
                text.to_string()
            };
            marks = marks.text(format!("mark-{id}"), label);
        }
        marks = marks.separator().text("mark-", "Clear bookmark");
        menu = menu.item(&marks.build().map_err(|e| e.to_string())?);
        if !panel.screens.is_empty() {
            let mut screens = SubmenuBuilder::new(&app, "Move to display");
            for (i, label) in panel.screens.iter().enumerate() {
                screens = screens.text(format!("screen-{i}"), label);
            }
            menu = menu.item(&screens.build().map_err(|e| e.to_string())?);
        }
        if !panel.timer {
            menu = menu.text("chooser", "Settings · choose pet and size");
        }
    }
    if !panel.update.is_empty() && !panel.timer {
        menu = menu.text("update", panel.update);
    }
    let menu = menu
        .item(&shortcut)
        .separator()
        .text("quit", "Quit Mochi")
        .build()
        .map_err(|e| e.to_string())?;
    app.tray_by_id("mochi")
        .ok_or("Tray unavailable")?
        .set_menu(Some(menu))
        .map_err(|e| e.to_string())
}
