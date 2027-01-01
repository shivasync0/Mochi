export const minHeight = 96,
  maxHeight = 200,
  defaultHeight = 128;
export function petHeight(value: unknown) {
  const n = Number(value);
  if (!Number.isFinite(n) || !n) return defaultHeight;
  return Math.max(minHeight, Math.min(maxHeight, Math.round(n)));
}

// These are logical window dimensions, with headroom for jumps and the timer.
// Tauri converts them to physical pixels on the active monitor.
export function frameFor(height: number) {
  const h = petHeight(height);
  return { width: Math.ceil(h * 1.62), height: Math.ceil(h * 1.41) };
}
