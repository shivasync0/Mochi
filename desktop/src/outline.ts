// Half-open horizontal runs. Downsample to logical pixels before IPC.
export function runs(pixels: Uint8ClampedArray, width: number, height: number) {
  const ranges: number[][] = [];
  for (let y = 0; y < height; y++) {
    let start = -1;
    for (let x = 0; x <= width; x++) {
      const painted = x < width && pixels[(y * width + x) * 4 + 3] > 0;
      if (painted && start === -1) start = x;
      if (!painted && start >= 0) {
        ranges.push([y, start, x]);
        start = -1;
      }
    }
  }
  return ranges;
}
