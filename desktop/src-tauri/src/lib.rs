mod links;
mod awareness;
mod context;
mod scenery;
mod outline;
mod packs;
mod source;
mod tray;
mod updates;
pub fn run() {
    tauri::Builder::default()
        .manage(scenery::Layer::default())
        .manage(awareness::Sessions::default())
        .on_window_event(scenery::follow)
        .manage(updates::Download::default())
        .manage(links::Pending::default())
        .plugin(tauri_plugin_single_instance::init(|app, args, _| {
            links::receive(app, args)
        }))
        .plugin(tauri_plugin_deep_link::init())
        .manage(tray::Hotkey::default())
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .setup(|app| {
            if option_env!("MOCHI_UPDATE_ENABLED") == Some("1") {
                app.handle()
                    .plugin(tauri_plugin_updater::Builder::new().build())?;
            }
            tray::setup(app)?;
            links::receive(app.handle(), std::env::args().collect());
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            outline::outline,
            context::work_context,
            scenery::scenery,
            scenery::current_scene,
            updates::check_update,
            updates::apply_update,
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
