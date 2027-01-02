mod outline;
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![outline::outline])
        .run(tauri::generate_context!())
        .expect("Could not launch Mochi");
}
