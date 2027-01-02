use std::sync::Mutex;
use tauri::{Emitter, Manager, PhysicalPosition, WebviewUrl, WebviewWindow, WebviewWindowBuilder};

#[derive(Default)]
pub struct Layer(Mutex<Option<serde_json::Value>>);

// A separate, non-activating window lets the audience see the scenery without
// expanding the native input region around the pet.
fn align(main: &WebviewWindow, layer: &WebviewWindow) -> tauri::Result<()> {
    let p = main.outer_position()?;
    let a = main.inner_size()?;
    let b = layer.inner_size()?;
    let mut x = p.x + (a.width as i32 - b.width as i32) / 2;
    let mut y = p.y + a.height as i32 - b.height as i32;
    let speech = main.state::<Layer>().0.lock().ok().is_some_and(|s| {
        s.as_ref()
            .and_then(|v| v.get("text"))
            .is_some_and(|text| text.is_string())
    });
    // Keep complaints readable even while dragging through a corner.
    // Prop placement remains locked to the paw, independent of this offset.
    if speech {
        if let Some(monitor) = main.current_monitor()? {
            let area = monitor.work_area();
            let dpi = monitor.scale_factor();
            let center = b.width as i32 / 2;
            let half = ((135.0 * dpi).ceil() as i32).min(area.size.width as i32 / 2);
            let left = area.position.x;
            x = (x + center).clamp(left + half, left + area.size.width as i32 - half) - center;
            let clearance = (120.0 * dpi).ceil() as i32;
            if p.y < area.position.y + clearance {
                y += a.height as i32 + clearance;
            }
        }
    }
    layer.set_position(PhysicalPosition::new(x, y))
}
pub fn follow(main: &tauri::Window, event: &tauri::WindowEvent) {
    if main.label() != "main" {
        return;
    }
    if let Some(layer) = main.get_webview_window("scenery") {
        match event {
            tauri::WindowEvent::Moved(_) | tauri::WindowEvent::Resized(_)
                if layer.is_visible().unwrap_or(false) =>
            {
                if let Some(owner) = main.get_webview_window("main") {
                    let _ = align(&owner, &layer);
                }
            }
            tauri::WindowEvent::Destroyed => {
                let _ = layer.destroy();
            }
            _ => {}
        }
    }
}
#[tauri::command]
pub fn current_scene(state: tauri::State<'_, Layer>) -> Option<serde_json::Value> {
    state.0.lock().ok()?.clone()
}
#[tauri::command]
pub async fn scenery(
    window: WebviewWindow,
    state: tauri::State<'_, Layer>,
    scene: Option<serde_json::Value>,
) -> Result<(), String> {
    if window.label() != "main" {
        return Err("Only the desktop may open scenery".into());
    }
    *state.0.lock().map_err(|_| "Layer unavailable")? = scene.clone();
    let app = window.app_handle();
    let update = || -> tauri::Result<()> {
        let existing = app.get_webview_window("scenery");
        if scene.is_none() {
            if let Some(layer) = existing {
                layer.emit_to("scenery", "scene", &scene)?;
                layer.hide()?;
            }
            return Ok(());
        }
        let layer = if let Some(win) = existing {
            win
        } else {
            let win = WebviewWindowBuilder::new(
                app,
                "scenery",
                WebviewUrl::App("index.html?scenery".into()),
            )
            .parent(&window)?
            .inner_size(394., 466.)
            .resizable(false)
            .decorations(false)
            .shadow(false)
            .focusable(false)
            .focused(false)
            .transparent(true)
            .visible(false)
            .skip_taskbar(true)
            .always_on_top(true)
            .build()?;
            win.set_ignore_cursor_events(true)?;
            win
        };
        if let Some(main) = app.get_webview_window("main") {
            align(&main, &layer)?;
            layer.emit_to("scenery", "scene", &scene)?;
            if main.is_visible()? && !layer.is_visible()? {
                layer.show()?;
            }
        }
        Ok(())
    };
    update().map_err(|e| e.to_string())
}
