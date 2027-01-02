//! Verify a staged update with the actual test key before manual installation.
use base64::{Engine, engine::general_purpose::STANDARD};
use minisign_verify::{PublicKey, Signature};
use std::{fs, path::PathBuf};

fn decode(s: &str) -> String {
    String::from_utf8(STANDARD.decode(s.trim()).expect("base64")).expect("UTF-8")
}
fn json(path: PathBuf) -> serde_json::Value {
    serde_json::from_slice(&fs::read(path).expect("staged JSON")).expect("valid JSON")
}
fn main() {
    let dir = PathBuf::from(
        std::env::args_os()
            .nth(1)
            .expect("test-distribution directory"),
    );
    let config = json(dir.join("local-config.json"));
    if dir.ends_with("beta-distribution") {
        assert_eq!(
            config["plugins"]["updater"]["endpoints"][0],
            "https://github.com/shivasync0/Mochi/releases/download/windows-beta/latest.json"
        );
        assert_eq!(
            config["plugins"]["updater"]["pubkey"],
            include_str!("../../beta-updater.pub").trim()
        );
        assert_eq!(config["plugins"]["updater"]["requireSignedVersion"], true);
    }
    let feed = json(dir.join("latest.json"));
    let key = PublicKey::decode(&decode(
        config["plugins"]["updater"]["pubkey"].as_str().unwrap(),
    ))
    .unwrap();
    let platform = &feed["platforms"]["windows-x86_64"];
    let version = env!("CARGO_PKG_VERSION");
    assert_eq!(feed["version"], version);
    let name = format!("Mochi_{version}_x64-setup.exe");
    assert_eq!(
        platform["url"],
        format!("https://github.com/shivasync0/Mochi/releases/download/v{version}/{name}")
    );
    let signature = Signature::decode(&decode(platform["signature"].as_str().unwrap())).unwrap();
    let mut data = fs::read(dir.parent().unwrap().join("release/bundle/nsis").join(name)).unwrap();
    key.verify(&data, &signature, true)
        .expect("valid installer signature");
    assert!(
        signature
            .trusted_comment()
            .split('\t')
            .any(|x| x == format!("version:{version}"))
    );
    *data.last_mut().unwrap() ^= 1;
    assert!(key.verify(&data, &signature, true).is_err());
    println!("Verified installer, manifest URL and signed version. Altered installer rejected.");
}
