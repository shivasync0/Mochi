// Only category labels leave this module. No hooks, page access, capture or history.
#[derive(Clone, Copy, Debug, PartialEq, Eq, serde::Serialize)]
#[serde(rename_all = "lowercase")]
enum Kind {
    Movies,
    Github,
    Editors,
    Stack,
    Youtube,
    Calls,
    Games,
    Study,
}

#[derive(Default, serde::Serialize)]
pub struct Signals {
    current: Option<Kind>,
    entered: bool,
    background: Option<Kind>,
    low: bool,
}

// A handle and process ID let us notice a close without reading background titles.
#[derive(Default)]
pub struct Sessions(std::sync::Mutex<Vec<(isize, u32, Kind)>>);

fn browser(app: &str) -> bool {
    matches!(
        app,
        "chrome"
            | "msedge"
            | "firefox"
            | "brave"
            | "vivaldi"
            | "opera"
            | "arc"
            | "zen"
            | "msedge_proxy"
            | "chrome_proxy"
            | "waterfox"
            | "browser"
    )
}

fn classify(exe: &str, title: &str) -> Option<Kind> {
    use Kind::*;
    let app = exe.strip_suffix(".exe").unwrap_or(exe);
    let web = browser(app);
    let has = |patterns: &[&str]| patterns.iter().any(|p| title.contains(p));
    if matches!(app, "zoom" | "caphost" | "zoomworkplace" | "zmeeting")
        || (web
            && has(&[
                "google meet",
                "meet - ",
                "meet.google.com",
                "zoom meeting",
                "zoom workplace",
                "zoom.us/wc",
                "zoom webinar",
            ]))
    {
        return Some(Calls);
    }
    if matches!(
        app,
        "vlc"
            | "mpv"
            | "mpc-hc"
            | "mpc-hc64"
            | "mpc-be64"
            | "potplayermini64"
            | "potplayermini"
            | "wmplayer"
            | "video.ui"
            | "netflix"
            | "primevideo"
            | "amazonprimevideo"
            | "mediaplayer"
            | "kmplayer"
    ) || ((web || app == "applicationframehost")
        && has(&["netflix", "prime video", "primevideo.com", "movies & tv"]))
    {
        return Some(Movies);
    }
    if matches!(
        app,
        "code"
            | "code - insiders"
            | "cursor"
            | "windsurf"
            | "devenv"
            | "idea64"
            | "webstorm64"
            | "rider64"
            | "pycharm64"
            | "sublime_text"
            | "notepad++"
            | "zed"
            | "nvim"
            | "androidstudio"
            | "studio64"
            | "eclipse"
            | "atom"
            | "vscodium"
            | "codium"
    ) {
        return Some(Editors);
    }
    if matches!(app, "githubdesktop" | "github") {
        return Some(Github);
    }
    if matches!(
        app,
        "winword"
            | "acrord32"
            | "acrobat"
            | "sumatrapdf"
            | "foxitpdfreader"
            | "foxitreader"
            | "pdfxedit"
            | "okular"
            | "soffice"
            | "soffice.bin"
            | "wps"
    ) {
        return Some(Study);
    }
    if matches!(
        app,
        "valorant-win64-shipping"
            | "valorant"
            | "fortniteclient-win64-shipping"
            | "cs2"
            | "csgo"
            | "dota2"
            | "league of legends"
            | "gta5"
            | "gta5_enhanced"
            | "rocketleague"
            | "robloxplayerbeta"
            | "minecraft.windows"
            | "eldenring"
            | "r5apex"
            | "overwatch"
            | "genshinimpact"
            | "starrail"
            | "tslgame"
            | "witcher3"
            | "rdr2"
            | "cyberpunk2077"
            | "destiny2"
            | "rainbowsix"
            | "terraria"
            | "stardew valley"
            | "hollow_knight"
            | "among us"
            | "fc25"
            | "fc26"
            | "bg3"
            | "bg3_dx11"
    ) || app.ends_with("-win64-shipping")
        || (app == "javaw" && title.starts_with("minecraft"))
    {
        return Some(Games);
    }
    if web {
        if has(&["youtube music", " - youtube", "youtube.com"]) || title.starts_with("youtube") {
            return Some(Youtube);
        }
        if has(&["stack overflow", "stackoverflow.com"]) {
            return Some(Stack);
        }
        if has(&["google docs", "docs.google.com", ".pdf", "word for the web"]) {
            return Some(Study);
        }
        if has(&["github", "github.com"]) {
            return Some(Github);
        }
    }
    None
}

#[cfg(windows)]
fn foreground(win: windows_sys::Win32::Foundation::HWND, pid: u32) -> Option<Kind> {
    use windows_sys::Win32::{
        Foundation::CloseHandle, System::Threading::*, UI::WindowsAndMessaging::GetWindowTextW,
    };
    unsafe {
        let handle = OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, 0, pid);
        if handle.is_null() {
            return None;
        }
        let mut image = [0u16; 1024];
        let mut n = image.len() as u32;
        let ok = QueryFullProcessImageNameW(handle, 0, image.as_mut_ptr(), &mut n);
        CloseHandle(handle);
        if ok == 0 {
            return None;
        }
        let path = &image[..n as usize];
        let exe = String::from_utf16_lossy(path.rsplit(|c| *c == 92).next()?).to_ascii_lowercase();
        if let Some(kind) = classify(&exe, "") {
            return Some(kind);
        }
        // Only browser tabs, hosted apps and Java games need a title. Never ask
        // the editor, PDF reader or word processor for its open file name.
        let app = exe.trim_end_matches(".exe");
        if !browser(app) && !matches!(app, "javaw" | "applicationframehost") {
            return None;
        }
        if win != windows_sys::Win32::UI::WindowsAndMessaging::GetForegroundWindow() {
            return None;
        }
        let mut buffer = [0u16; 1024];
        let len = GetWindowTextW(win, buffer.as_mut_ptr(), buffer.len() as i32);
        let title = String::from_utf16_lossy(&buffer[..len as usize]).to_ascii_lowercase();
        classify(&exe, &title)
    }
}

fn low_battery(ac: u8, percent: u8, flags: u8) -> bool {
    ac == 0 && percent <= 20 && flags & (128 | 8) == 0
}

#[cfg(windows)]
pub fn sample(
    sessions: &Sessions,
    apps: bool,
    power: bool,
    win: windows_sys::Win32::Foundation::HWND,
) -> Signals {
    use windows_sys::Win32::{
        System::Power::*,
        UI::WindowsAndMessaging::{
            GetForegroundWindow, GetWindowThreadProcessId, IsWindow, IsWindowVisible,
        },
    };
    let mut out = Signals::default();
    if power {
        let mut p = SYSTEM_POWER_STATUS::default();
        if unsafe { GetSystemPowerStatus(&mut p) } != 0 {
            out.low = low_battery(p.ACLineStatus, p.BatteryLifePercent, p.BatteryFlag);
        }
    }
    let Ok(mut active) = sessions.0.lock() else {
        return out;
    };
    if !apps {
        active.clear();
        return out;
    }
    let pid_for = |hwnd| {
        let mut pid = 0;
        unsafe {
            GetWindowThreadProcessId(hwnd, &mut pid);
        }
        pid
    };
    active.retain(|&(id, pid, _)| unsafe {
        IsWindow(id as _) != 0 && IsWindowVisible(id as _) != 0 && pid_for(id as _) == pid
    });
    if !win.is_null() && !super::context::desktop_surface(win) {
        let pid = pid_for(win);
        if pid != 0 && pid != std::process::id() && win == unsafe { GetForegroundWindow() } {
            let kind = foreground(win, pid);
            if win == unsafe { GetForegroundWindow() } {
                out.current = kind;
                let id = win as isize;
                active.retain(|&(h, _, k)| h != id || Some(k) == kind);
                if let Some(k) = kind {
                    if !active.contains(&(id, pid, k)) {
                        active.push((id, pid, k));
                        out.entered = true;
                    }
                }
            }
        }
    }
    for key in [Kind::Calls, Kind::Movies, Kind::Games] {
        if active.iter().any(|&(_, _, k)| k == key) {
            out.background = Some(key);
            break;
        }
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn only_public_categories_cross_the_boundary() {
        use Kind::*;
        for (exe, title, kind) in [
            ("chrome.exe", "project · github", Github),
            ("msedge.exe", "site - netflix", Movies),
            ("primevideo.exe", "", Movies),
            ("vlc.exe", "", Movies),
            ("code.exe", "github", Editors),
            ("firefox.exe", "question - stack overflow", Stack),
            ("chrome.exe", "github - youtube", Youtube),
            ("chrome.exe", "meet - abc-defg-hij", Calls),
            ("zoom.exe", "", Calls),
            ("cs2.exe", "", Games),
            ("javaw.exe", "minecraft 1.20", Games),
            ("winword.exe", "", Study),
            ("brave.exe", "notes - google docs", Study),
            ("msedge.exe", "lecture.pdf", Study),
        ] {
            assert_eq!(classify(exe, title), Some(kind));
        }
        assert_eq!(classify("unrecognized.exe", "github"), None);
        assert_eq!(classify("chrome.exe", "ordinary browsing"), None);
        let json = serde_json::to_value(Signals::default()).unwrap();
        assert_eq!(
            json,
            serde_json::json!({"entered":false,"current":null,"background":null,"low":false})
        );
    }
    #[test]
    fn ignore_charging_and_unknown_levels() {
        assert!(low_battery(0, 20, 2));
        for (ac, level, flags) in [(0, 21, 0), (1, 5, 2), (0, 255, 0), (0, 3, 128), (0, 4, 8)] {
            assert!(!low_battery(ac, level, flags));
        }
    }
}
