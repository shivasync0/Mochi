use std::sync::Mutex;
use tauri::{Emitter, Manager};

#[derive(Default)]
pub struct Pending(Mutex<Option<String>>);

pub fn valid_id(id: &str) -> bool {
    (1..=48).contains(&id.len())
        && id.as_bytes()[0].is_ascii_lowercase()
        && id
            .bytes()
            .all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || c == b'-' || c == b'_')
        && !matches!(id, "con" | "aux" | "prn" | "nul")
}
fn parse(args: &[String]) -> Option<String> {
    let [_, url] = args else { return None };
    let id = url.strip_prefix("mochi://pet/")?;
    valid_id(id).then(|| id.to_owned())
}
pub fn receive(app: &tauri::AppHandle, args: Vec<String>) {
    if let Some(id) = parse(&args) {
        if let Ok(mut slot) = app.state::<Pending>().0.lock() {
            *slot = Some(id);
        }
        let _ = app.emit("mochi-link", ());
    }
}
#[tauri::command]
pub fn take_link(state: tauri::State<Pending>) -> Option<String> {
    state.0.lock().ok()?.take()
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn only_one_canonical_id() {
        let parse_one = |s: &str| parse(&["app".into(), s.into()]);
        assert_eq!(parse_one("mochi://pet/byte").as_deref(), Some("byte"));
        for s in [
            "mochi://pet/",
            "mochi://pet/../byte",
            "mochi://pet/%2Ffoo",
            "mochi://pet/byte?url=x",
            "mochi://pet/byte#fragment",
            "mochi://pet/https://example.org",
            "https://pet/byte",
            "mochi://pet/con",
            "mochi://pet/Byte",
        ] {
            assert_eq!(parse_one(s), None);
        }
        assert_eq!(
            parse(&["app".into(), "mochi://pet/pip".into(), "--arg".into()]),
            None
        )
    }
}
