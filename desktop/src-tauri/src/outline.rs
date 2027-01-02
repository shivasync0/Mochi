// Windows performs hit testing even before the webview receives a pointer event.
#[tauri::command]
pub fn outline(
    window: tauri::WebviewWindow,
    width: u32,
    height: u32,
    rows: Vec<[u32; 3]>,
) -> Result<(), String> {
    #[cfg(target_os = "windows")]
    {
        use std::ptr::null_mut;
        use windows_sys::Win32::Graphics::Gdi::{
            CombineRgn, CreateRectRgn, DeleteObject, RGN_OR, SetWindowRgn,
        };
        let hwnd = window.hwnd().map_err(|e| e.to_string())?.0;
        let size = window.inner_size().map_err(|e| e.to_string())?;
        if width > 400
            || height > 350
            || rows.len() > 8192
            || rows
                .iter()
                .any(|&[y, x, end]| y >= height || x >= end || end > width)
        {
            return Err("Invalid shape".into());
        }
        // Each owned handle is either transferred to Windows or released here.
        unsafe {
            let r = if width == 0 || height == 0 {
                null_mut()
            } else {
                let result = CreateRectRgn(0, 0, 0, 0);
                if result.is_null() {
                    return Err("No region handle".into());
                }
                for [y, x, end] in rows {
                    let row = CreateRectRgn(
                        (x * size.width / width) as i32,
                        (y * size.height / height) as i32,
                        (end * size.width / width) as i32,
                        ((y + 1) * size.height / height) as i32,
                    );
                    let ok = !row.is_null() && CombineRgn(result, result, row, RGN_OR) != 0;
                    if !row.is_null() {
                        DeleteObject(row);
                    }
                    if !ok {
                        DeleteObject(result);
                        return Err("Region allocation failed".into());
                    }
                }
                result
            };
            if SetWindowRgn(hwnd, r, 1) == 0 {
                if !r.is_null() {
                    DeleteObject(r);
                }
                return Err("Region update failed".into());
            }
        }
    }
    Ok(())
}
