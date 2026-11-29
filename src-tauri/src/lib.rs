use tauri::Manager;

#[tauri::command]
fn save_poster_image(
    app: tauri::AppHandle,
    filename: String,
    bytes: Vec<u8>,
) -> Result<String, String> {
    let safe_name = std::path::Path::new(&filename)
        .file_name()
        .and_then(|n| n.to_str())
        .filter(|n| !n.is_empty())
        .unwrap_or("nighttrain-storybook.png");

    let target_dir = app
        .path()
        .download_dir()
        .ok()
        .filter(|p| p.exists())
        .or_else(|| app.path().temp_dir().ok())
        .unwrap_or_else(std::env::temp_dir);

    let dest = target_dir.join(safe_name);
    std::fs::write(&dest, &bytes).map_err(|e| format!("保存图片失败: {e}"))?;
    Ok(dest.to_string_lossy().to_string())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![save_poster_image])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
