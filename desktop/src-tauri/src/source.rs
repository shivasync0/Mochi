use reqwest::{Client, Url, redirect::Policy};
use std::time::Duration;

pub const ROOT: &str = "https://github.com/shivasync0/Mochi/releases/latest/download";
pub fn release(url: &Url) -> bool {
    url.scheme() == "https"
        && url.username().is_empty()
        && url.password().is_none()
        && url.port().is_none()
        && url.host_str() == Some("github.com")
        && (url
            .path()
            .starts_with("/shivasync0/Mochi/releases/download/")
            || url
                .path()
                .starts_with("/shivasync0/Mochi/releases/latest/download/"))
}
fn allowed_redirect(url: &Url) -> bool {
    release(url)
        || (url.scheme() == "https"
            && url.port().is_none()
            && url.username().is_empty()
            && url.password().is_none()
            && url.host_str() == Some("release-assets.githubusercontent.com")
            && url.path().starts_with("/github-production-release-asset/"))
}
pub fn restrict(builder: reqwest::ClientBuilder) -> reqwest::ClientBuilder {
    builder
        .user_agent("Mochi-Desktop")
        .redirect(Policy::custom(|attempt| {
            if attempt.previous().len() >= 4 || !allowed_redirect(attempt.url()) {
                attempt.error("Untrusted release redirect")
            } else {
                attempt.follow()
            }
        }))
}
pub async fn asset(name: &str, max: usize) -> Result<Vec<u8>, String> {
    let client = restrict(Client::builder())
        .timeout(Duration::from_secs(50))
        .build()
        .map_err(|_| "Connection failed")?;
    let mut response = client
        .get(format!("{ROOT}/{name}"))
        .send()
        .await
        .and_then(|v| v.error_for_status())
        .map_err(|_| "No official pet release available")?;
    if response
        .content_length()
        .is_some_and(|len| len > max as u64)
    {
        return Err("Oversized asset".into());
    }
    let mut buf = Vec::new();
    while let Some(chunk) = response.chunk().await.map_err(|_| "Download interrupted")? {
        if buf.len() + chunk.len() > max {
            return Err("Oversized asset".into());
        }
        buf.extend_from_slice(&chunk)
    }
    Ok(buf)
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn only_official_release_assets() {
        assert!(release(
            &Url::parse(&format!("{ROOT}/latest.json")).unwrap()
        ));
        for s in [
            "http://github.com/shivasync0/Mochi/releases/download/v1/a",
            "https://github.com/other/Mochi/releases/download/v1/a",
            "https://github.com.evil.test/shivasync0/Mochi/releases/download/v1/a",
            "https://release-assets.githubusercontent.com/other",
            "https://github.com/shivasync0/Mochi/releases/download/../../../a",
        ] {
            assert!(!allowed_redirect(&Url::parse(s).unwrap()))
        }
    }
}
