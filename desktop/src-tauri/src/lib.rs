mod outline;
mod tray;
pub fn run() {
    tauri::Builder::default()
        .manage(tray::Hotkey::default())
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .setup(|app| {
            tray::setup(app)?;
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            outline::outline,
            tray::desktop_menu
        ])
        .run(tauri::generate_context!())
        .expect("Could not launch Mochi");
}
