import type { Monitor } from "@tauri-apps/api/window";

export function displayId(m: Monitor, i: number) {
  return m.name || "monitor-" + i;
}
export function bounds(m: Monitor, width: number, height: number) {
  const { position, size } = m.workArea;
  return {
    left: position.x,
    top: position.y,
    right: position.x + Math.max(0, size.width - width),
    floor:
      position.y +
      Math.max(0, size.height - height + Math.round(height * 0.087)),
    dpi: m.scaleFactor,
  };
}
export function destination(
  list: Monitor[],
  name: string,
  primary: Monitor | null,
) {
  return list.find((m, i) => displayId(m, i) === name) ?? primary ?? list[0];
}
