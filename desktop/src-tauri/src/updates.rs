use crate::source;
use std::{sync::Mutex, time::Duration};
use tauri_plugin_updater::{Update, UpdaterExt};

#[derive(Default)]
pub struct Download(Mutex<Option<(Update, Vec<u8>)>>);

// Tauri authenticates the download and the signed version. No URL is
// accepted from the frontend or from a mochi:// URI.
#[tauri::command]
pub async fn check_update(
    app: tauri::AppHandle,
    download: tauri::State<'_, Download>,
) -> Result<String, String> {
    if option_env!("MOCHI_UPDATE_ENABLED") != Some("1") {
        return Ok("disabled".into());
    }
    let check = app
        .updater_builder()
        .configure_client(source::restrict)
        .timeout(Duration::from_secs(90))
        .endpoints(vec![
            format!("{}/latest.json", source::ROOT)
                .parse()
                .map_err(|_| "Bad endpoint")?,
        ])
        .and_then(|b| b.build())
        .map_err(|e| e.to_string())?;
    let Some(update) = check.check().await.map_err(|e| e.to_string())? else {
        return Ok("current".into());
    };
    if !source::release(&update.download_url) {
        return Err("Unexpected installer location".into());
    }
    let bytes = update
        .download(|_, _| {}, || {})
        .await
        .map_err(|e| e.to_string())?;
    let version = update.version.clone();
    *download.0.lock().map_err(|_| "Update unavailable")? = Some((update, bytes));
    Ok(version)
}
#[tauri::command]
pub async fn apply_update(download: tauri::State<'_, Download>) -> Result<(), String> {
    let (update, bytes) = download
        .0
        .lock()
        .map_err(|_| "Update unavailable")?
        .take()
        .ok_or("No verified update")?;
    update.install(bytes).map_err(|e| e.to_string())
}
