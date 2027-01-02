//! A pack is a detached minisign signature line followed by one signed JSON object.
//! No ZIP extraction, URLs, scripts or plugin paths. Only verified bytes reach Three.js.
use crate::{links::valid_id, source};
use base64::{Engine, engine::general_purpose::STANDARD};
use minisign_verify::{PublicKey, Signature};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::{fs, io::Read, path::Path};
use tauri::Manager;
const LIMIT: usize = 48 * 1024 * 1024;
type Result<T> = std::result::Result<T, String>;

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct File {
    sha256: String,
    data: String,
}
impl File {
    fn bytes(self, max: usize) -> Result<Vec<u8>> {
        if self.data.len() > max * 2 {
            return Err("Pet file too large".into());
        }
        let bytes = STANDARD
            .decode(self.data)
            .map_err(|_| "Bad file encoding")?;
        if bytes.len() > max
            || Sha256::digest(&bytes)
                .iter()
                .map(|b| format!("{b:02x}"))
                .collect::<String>()
                != self.sha256
        {
            return Err("Pet file integrity check failed".into());
        }
        Ok(bytes)
    }
}
#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct Pack {
    version: u8,
    id: String,
    config: File,
    model: Option<File>,
    portrait: Option<File>,
}
#[derive(Serialize, Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
struct Profile {
    name: String,
    species: Option<String>,
    personality: String,
    order: Option<u16>,
    placeholder: Option<String>,
    about: Option<String>,
    scale: f64,
    walk_speed: f64,
    dialogue: std::collections::BTreeMap<String, Vec<String>>,
}
#[derive(Serialize)]
pub struct Card {
    id: String,
    profile: Profile,
    portrait: Option<String>,
    model: bool,
}
struct Verified {
    card: Card,
    glb: Option<Vec<u8>>,
}
fn validate_glb(data: &[u8]) -> Result<()> {
    let word = |offset| u32::from_le_bytes(data[offset..offset + 4].try_into().unwrap()) as usize;
    if data.len() < 28
        || &data[..4] != b"glTF"
        || word(4) != 2
        || word(8) != data.len()
        || &data[16..20] != b"JSON"
    {
        return Err("Invalid GLB".into());
    }
    let end = 20 + word(12);
    if end + 8 > data.len()
        || word(12) > 8 * 1024 * 1024
        || &data[end + 4..end + 8] != b"BIN\0"
        || end + 8 + word(end) != data.len()
    {
        return Err("Expected one embedded binary buffer".into());
    }
    let doc: serde_json::Value =
        serde_json::from_slice(&data[20..end]).map_err(|_| "Invalid GLB JSON")?;
    fn has_external(v: &serde_json::Value) -> bool {
        match v {
            serde_json::Value::Object(m) => m
                .iter()
                .any(|(k, v)| k == "uri" || k == "script" || has_external(v)),
            serde_json::Value::Array(a) => a.iter().any(has_external),
            _ => false,
        }
    }
    if has_external(&doc)
        || doc["buffers"].as_array().map(Vec::len) != Some(1)
        || doc["images"].as_array().is_some_and(|images| {
            images.iter().any(|i| {
                !i["bufferView"].is_u64()
                    || !matches!(
                        i["mimeType"].as_str(),
                        Some("image/png" | "image/jpeg" | "image/webp")
                    )
            })
        })
    {
        return Err("Only embedded GLB data is permitted".into());
    }
    Ok(())
}
fn unpack(id: &str, bytes: &[u8], key: &str) -> Result<Verified> {
    if !valid_id(id) || bytes.len() > LIMIT {
        return Err("Invalid pet".into());
    }
    let line = bytes
        .iter()
        .take(2048)
        .position(|b| *b == b'\n')
        .ok_or("Missing signature")?;
    let decode = |v: &[u8]| {
        STANDARD
            .decode(v)
            .ok()
            .and_then(|b| String::from_utf8(b).ok())
            .ok_or("Invalid signing data")
    };
    let public = PublicKey::decode(&decode(key.as_bytes())?).map_err(|_| "No trusted pack key")?;
    let sig = Signature::decode(&decode(&bytes[..line])?).map_err(|_| "Invalid signature")?;
    let data = &bytes[line + 1..];
    public
        .verify(data, &sig, true)
        .map_err(|_| "Pet signature rejected")?;
    let p: Pack = serde_json::from_slice(data).map_err(|_| "Invalid pet pack")?;
    if p.version != 1 || p.id != id {
        return Err("Pet identity mismatch".into());
    }
    let profile: Profile =
        serde_json::from_slice(&p.config.bytes(16384)?).map_err(|_| "Invalid pet config")?;
    if !(0.1..=4.0).contains(&profile.scale)
        || !(1.0..=300.0).contains(&profile.walk_speed)
        || profile.name.trim().is_empty()
        || profile.name.len() > 80
        || profile
            .dialogue
            .get("greeting")
            .is_none_or(|a| a.is_empty())
        || profile
            .placeholder
            .as_deref()
            .is_some_and(|s| !matches!(s, "byte" | "noodle" | "mochi" | "ember" | "ziggy" | "pip"))
    {
        return Err("Unsupported pet profile".into());
    }
    let glb = p.model.map(|m| m.bytes(32 * 1024 * 1024)).transpose()?;
    if let Some(b) = &glb {
        validate_glb(b)?;
    }
    let mut portrait = None;
    if let Some(file) = p.portrait {
        let b = file.bytes(1024 * 1024)?;
        if !b.starts_with(b"RIFF") || b.get(8..12) != Some(b"WEBP") {
            return Err("Invalid WebP".into());
        }
        portrait = Some(format!("data:image/webp;base64,{}", STANDARD.encode(b)))
    }
    Ok(Verified {
        card: Card {
            id: p.id,
            profile,
            portrait,
            model: glb.is_some(),
        },
        glb,
    })
}
fn key() -> Result<&'static str> {
    option_env!("MOCHI_PACK_PUBLIC_KEY").ok_or("Remote packs disabled".into())
}
fn folder(app: &tauri::AppHandle) -> Result<std::path::PathBuf> {
    app.path()
        .app_local_data_dir()
        .map(|d| d.join("pets"))
        .map_err(|e| e.to_string())
}
fn read(dir: &Path, id: &str) -> Result<Verified> {
    if !valid_id(id) {
        return Err("Invalid pet ID".into());
    }
    let mut bytes = Vec::new();
    fs::File::open(dir.join(format!("pet-{id}.mochi")))
        .and_then(|f| f.take((LIMIT + 1) as u64).read_to_end(&mut bytes))
        .map_err(|_| "Missing pet")?;
    unpack(id, &bytes, key()?)
}
#[tauri::command]
pub async fn install_pet(app: tauri::AppHandle, id: String) -> Result<Card> {
    if !valid_id(&id) {
        return Err("Invalid pet ID".into());
    }
    let public = key()?;
    let file = format!("pet-{id}.mochi");
    let data = source::asset(&file, LIMIT).await?;
    let verified = unpack(&id, &data, public)?;
    let dir = folder(&app)?;
    fs::create_dir_all(&dir).map_err(|_| "Could not create pet folder")?;
    let tmp = dir.join(format!("{file}.part"));
    fs::write(&tmp, data)
        .and_then(|_| fs::rename(&tmp, dir.join(file)))
        .map_err(|_| "Pet could not be saved")?;
    Ok(verified.card)
}
#[tauri::command]
pub async fn installed_pets(app: tauri::AppHandle) -> Result<Vec<Card>> {
    let dir = folder(&app)?;
    let mut cards = Vec::new();
    if let Ok(entries) = fs::read_dir(&dir) {
        for entry in entries.flatten() {
            let name = entry.file_name();
            if let Some(id) = name
                .to_str()
                .and_then(|s| s.strip_prefix("pet-"))
                .and_then(|s| s.strip_suffix(".mochi"))
            {
                if let Ok(v) = read(&dir, id) {
                    cards.push(v.card)
                }
            }
        }
    }
    cards.sort_by(|a, b| a.id.cmp(&b.id));
    Ok(cards)
}
#[tauri::command]
pub async fn installed_model(app: tauri::AppHandle, id: String) -> Result<tauri::ipc::Response> {
    let model = read(&folder(&app)?, &id)?.glb.ok_or("No GLB")?;
    Ok(tauri::ipc::Response::new(model))
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn reject_bad_hash_and_untrusted_bytes() {
        assert!(
            File {
                data: STANDARD.encode("example"),
                sha256: "0".repeat(64)
            }
            .bytes(64)
            .is_err()
        );
        assert!(unpack("mochi", b"fake\n{}", "").is_err());
    }
    #[test]
    fn bundled_model_is_embedded() {
        let mut data = fs::read("../../shared/characters/mochi/model.glb").unwrap();
        validate_glb(&data).unwrap();
        let i = data.windows(6).position(|w| w == b"\"name\"").unwrap();
        data[i..i + 6].copy_from_slice(b"\"uri\" ");
        assert!(validate_glb(&data).is_err());
    }
    #[test]
    fn check_test_packs() {
        if let Ok(dir) = std::env::var("MOCHI_TEST_PACKS") {
            for id in ["mochi", "pip", "noodle", "ziggy", "byte", "ember"] {
                let mut bytes = fs::read(Path::new(&dir).join(format!("pet-{id}.mochi"))).unwrap();
                assert!(unpack(id, &bytes, key().unwrap()).is_ok());
                assert!(unpack("wrong", &bytes, key().unwrap()).is_err());
                *bytes.last_mut().unwrap() ^= 1;
                assert!(unpack(id, &bytes, key().unwrap()).is_err());
            }
        }
    }
}
