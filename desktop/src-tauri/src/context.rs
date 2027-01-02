// Window geometry does not require access to app names or titles.
#[derive(serde::Serialize)]
pub struct WorkContext {
    idle_ms: u32,
    quiet: bool,
    edge: Option<[i32; 4]>,
    signals: crate::awareness::Signals,
}

#[cfg(windows)]
fn pause_for_windows(mode: i32, remote: bool, full_screen: bool) -> bool {
    use windows_sys::Win32::UI::Shell::{QUNS_ACCEPTS_NOTIFICATIONS, QUNS_BUSY};
    // Windows can report BUSY for a maximized work window with an auto-hidden
    // taskbar. Check its actual display coverage before suspending interaction.
    remote || full_screen || !matches!(mode, QUNS_ACCEPTS_NOTIFICATIONS | QUNS_BUSY)
}

#[cfg(windows)]
fn covers_monitor(window: [i32; 4], screen: [i32; 4]) -> bool {
    window[0] <= screen[0]
        && window[1] <= screen[1]
        && window[2] >= screen[2]
        && window[3] >= screen[3]
}

#[cfg(windows)]
pub(crate) fn desktop_surface(win: windows_sys::Win32::Foundation::HWND) -> bool {
    use windows_sys::Win32::UI::WindowsAndMessaging::{
        GetClassNameW, GetDesktopWindow, GetShellWindow,
    };
    unsafe {
        if win == GetShellWindow() || win == GetDesktopWindow() {
            return true;
        }
        // Explorer may place icons and wallpaper on a separate full-size worker.
        let mut class = [0u16; 32];
        let n = GetClassNameW(win, class.as_mut_ptr(), class.len() as i32);
        let name = &class[..n as usize];
        name.iter().copied().eq("WorkerW".encode_utf16())
            || name.iter().copied().eq("Progman".encode_utf16())
    }
}

#[tauri::command]
pub fn work_context(
    window: tauri::WebviewWindow,
    sessions: tauri::State<'_, crate::awareness::Sessions>,
    apps: Option<bool>,
    power: Option<bool>,
) -> WorkContext {
    let mut state = WorkContext {
        idle_ms: u32::MAX,
        quiet: true,
        edge: None,
        signals: Default::default(),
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
                Shell::SHQueryUserNotificationState,
                WindowsAndMessaging::{
                    GW_HWNDNEXT, GWL_EXSTYLE, GetForegroundWindow, GetSystemMetrics, GetWindow,
                    GetWindowLongW, GetWindowRect, IsIconic, IsWindowVisible, SM_REMOTESESSION,
                    WS_EX_TOOLWINDOW,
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
        if SHQueryUserNotificationState(&mut mode) < 0 {
            return state;
        }
        let remote = GetSystemMetrics(SM_REMOTESESSION) != 0;
        let mut win = GetForegroundWindow();
        if window.label() == "main" {
            state.signals =
                crate::awareness::sample(&sessions, apps == Some(true), power == Some(true), win);
        }
        // Opening the test menu or petting Mochi gives the pet focus. Find the
        // application immediately behind it, skipping palettes and tool windows.
        if window.hwnd().is_ok_and(|own| own.0 == win) {
            for _ in 0..48 {
                win = GetWindow(win, GW_HWNDNEXT);
                if win.is_null() {
                    break;
                }
                if IsWindowVisible(win) != 0
                    && IsIconic(win) == 0
                    && GetWindowLongW(win, GWL_EXSTYLE) as u32 & WS_EX_TOOLWINDOW == 0
                {
                    break;
                }
            }
        }
        if win.is_null()
            || window.hwnd().is_ok_and(|own| own.0 == win)
            || IsWindowVisible(win) == 0
            || IsIconic(win) != 0
        {
            // No confirmed application bounds. Retain the OS warning if busy.
            state.quiet =
                remote || mode != windows_sys::Win32::UI::Shell::QUNS_ACCEPTS_NOTIFICATIONS;
            return state;
        }
        if desktop_surface(win) {
            state.quiet = pause_for_windows(mode, remote, false);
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
            let rect = [r.left, r.top, r.right, r.bottom];
            let full_screen = covers_monitor(rect, [full.left, full.top, full.right, full.bottom]);
            state.quiet = pause_for_windows(mode, remote, full_screen);
            if !state.quiet && r.right - r.left > 220 {
                state.edge = Some(rect);
            }
        }
    }
    state
}

#[cfg(all(test, windows))]
mod tests {
    use super::*;
    use windows_sys::Win32::UI::Shell::*;

    #[test]
    fn busy_maximized_work_keeps_play_available() {
        let screen = [0, 0, 1366, 768];
        for bounds in [[0, 0, 1366, 767], [0, 0, 1366, 720]] {
            assert!(!pause_for_windows(
                QUNS_BUSY,
                false,
                covers_monitor(bounds, screen)
            ));
        }
        assert!(covers_monitor([-1920, 0, 0, 1080], [-1920, 0, 0, 1080]));
        assert!(pause_for_windows(
            QUNS_BUSY,
            false,
            covers_monitor(screen, screen)
        ));
        assert!(pause_for_windows(QUNS_ACCEPTS_NOTIFICATIONS, false, true));
    }

    #[test]
    fn presentation_games_remote_and_unknown_states_still_pause() {
        for mode in [
            QUNS_PRESENTATION_MODE,
            QUNS_RUNNING_D3D_FULL_SCREEN,
            QUNS_NOT_PRESENT,
            QUNS_QUIET_TIME,
            QUNS_APP,
            0,
        ] {
            assert!(pause_for_windows(mode, false, false));
        }
        assert!(pause_for_windows(QUNS_ACCEPTS_NOTIFICATIONS, true, false));
        assert!(pause_for_windows(QUNS_BUSY, true, false));
    }
}
