mod links;
mod outline;
mod packs;
mod source;
mod tray;
pub fn run() {
    tauri::Builder::default()
        .manage(links::Pending::default())
        .plugin(tauri_plugin_single_instance::init(|app, args, _| {
            links::receive(app, args)
        }))
        .plugin(tauri_plugin_deep_link::init())
        .manage(tray::Hotkey::default())
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .setup(|app| {
            tray::setup(app)?;
            links::receive(app.handle(), std::env::args().collect());
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            outline::outline,
            links::take_link,
            packs::install_pet,
            packs::installed_pets,
            packs::installed_model,
            tray::show_pet,
            tray::desktop_menu
        ])
        .run(tauri::generate_context!())
        .expect("Could not launch Mochi");
}
