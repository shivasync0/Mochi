export function shakeDetector() {
  let x = 0,
    y = 0,
    axis = 0,
    turns = 0,
    stamp = 0,
    began = 0,
    cool = 0;
  function reset(px: number, py: number, t: number) {
    x = px;
    y = py;
    axis = turns = 0;
    stamp = began = t;
  }
  return {
    reset,
    move(px: number, py: number, t: number) {
      const dx = px - x,
        dy = py - y;
      if (t < cool || t - stamp > 235) {
        reset(px, py, t);
        return false;
      }
      const delta = Math.abs(dx) > Math.abs(dy) ? dx : dy;
      if (Math.abs(delta) < 30) return false;
      const direction =
        Math.sign(delta) * (Math.abs(dx) > Math.abs(dy) ? 1 : 2);
      if (direction === -axis) turns++;
      else if (direction !== axis) {
        turns = 0;
        began = stamp;
      }
      x = px;
      y = py;
      axis = direction;
      stamp = t;
      if (turns < 3) return false;
      // Four slow, deliberate direction changes are ordinary positioning.
      if (t - began > 680) {
        reset(px, py, t);
        return false;
      }
      reset(px, py, t);
      cool = t + 420;
      return true;
    },
  };
}
