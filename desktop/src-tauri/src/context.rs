// Never read keystrokes, titles, screenshots, process names or document contents.
#[derive(serde::Serialize)]
pub struct WorkContext {
    idle_ms: u32,
    quiet: bool,
    edge: Option<[i32; 3]>,
}

#[tauri::command]
pub fn work_context(window: tauri::WebviewWindow) -> WorkContext {
    let mut state = WorkContext {
        idle_ms: u32::MAX,
        quiet: true,
        edge: None,
    };
    #[cfg(windows)]
    unsafe {
        use windows_sys::Win32::{
            Foundation::RECT,
            Graphics::Gdi::{
                GetMonitorInfoW, MONITOR_DEFAULTTONEAREST, MONITORINFO, MonitorFromWindow,
            },
            System::SystemInformation::GetTickCount,
            UI::{
                Input::KeyboardAndMouse::{GetLastInputInfo, LASTINPUTINFO},
                Shell::{QUNS_ACCEPTS_NOTIFICATIONS, SHQueryUserNotificationState},
                WindowsAndMessaging::{
                    GetDesktopWindow, GetForegroundWindow, GetShellWindow, GetSystemMetrics,
                    GetWindowRect, IsIconic, IsWindowVisible, SM_REMOTESESSION,
                },
            },
        };
        let mut input = LASTINPUTINFO {
            cbSize: std::mem::size_of::<LASTINPUTINFO>() as u32,
            dwTime: 0,
        };
        if GetLastInputInfo(&mut input) == 0 {
            return state;
        }
        state.idle_ms = GetTickCount().wrapping_sub(input.dwTime);
        let mut mode = 0;
        state.quiet = SHQueryUserNotificationState(&mut mode) < 0
            || mode != QUNS_ACCEPTS_NOTIFICATIONS
            || GetSystemMetrics(SM_REMOTESESSION) != 0;
        let win = GetForegroundWindow();
        if win.is_null()
            || win == GetShellWindow()
            || win == GetDesktopWindow()
            || window.hwnd().is_ok_and(|own| own.0 == win)
            || IsWindowVisible(win) == 0
            || IsIconic(win) != 0
        {
            return state;
        }
        let mut r = RECT::default();
        let mut m = MONITORINFO {
            cbSize: std::mem::size_of::<MONITORINFO>() as u32,
            ..Default::default()
        };
        if GetWindowRect(win, &mut r) != 0
            && GetMonitorInfoW(MonitorFromWindow(win, MONITOR_DEFAULTTONEAREST), &mut m) != 0
        {
            let full = m.rcMonitor;
            state.quiet |= r.left <= full.left
                && r.right >= full.right
                && r.top <= full.top
                && r.bottom >= full.bottom;
            if !state.quiet && r.right - r.left > 220 {
                state.edge = Some([r.left, r.top, r.right]);
            }
        }
    }
    state
}
