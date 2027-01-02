import { ease, pulse, gust, dip } from "./beats.ts";

export type Position = {
  x: number;
  y: number;
  left: number;
  right: number;
  floor: number;
  top: number;
  width: number;
  height: number;
  dpi: number;
};
export type Edge = [number, number, number, number?];
export function hideAt(p: Position, e: Edge | null, t: number) {
  if (!e) return;
  const [a, top, b, bottom] = e;
  const left = Math.max(p.left, a),
    right = Math.min(p.right, b - p.width);
  if (
    right - left < p.width * 0.32 ||
    top < p.top + p.height ||
    top + p.height * 0.82 > p.floor + p.height ||
    (bottom !== undefined && bottom - top < p.height * 0.82)
  )
    return;
  // Jump above the top border before diving behind it. Cross the window
  // under cover, then peek from the opposite side and bow on the way out.
  const enter = ease(t, 0, 1.17),
    exit = ease(t, 6.16, 7.76);
  const blend = enter * (1 - exit);
  const travel = ease(t, 3.57, 4.56);
  const depth =
    0.89 * ease(t, 1.21, 2.07) -
    0.49 * ease(t, 2.39, 2.88) +
    0.49 * ease(t, 3.12, 3.63) -
    0.59 * ease(t, 4.53, 4.98) -
    0.3 * ease(t, 5.55, 6.1);
  const x = p.x + (left + (right - left) * (0.1 + 0.8 * travel) - p.x) * blend;
  const y = p.floor + (top - p.height * (0.955 - depth) - p.floor) * blend;
  return {
    x,
    y,
    cut: t > 1.21 && t < 6.1 ? Math.max(0, Math.min(1, (top - y) / p.height)) : 1,
  };
}
export function crossScreen(p: Position, t: number, kite: boolean) {
  const toRight = p.x <= (p.left + p.right) / 2;
  const margin = Math.min((p.right - p.left) * 0.1, p.height * 0.057);
  const from = toRight ? p.left + margin : p.right - margin;
  const to = toRight ? p.right - margin : p.left + margin;
  const takeoff = ease(t, 0.22, 1.31);
  const path = ease(t, 1.3, 7.21);
  const x = p.x + (from - p.x) * takeoff + (to - from) * path;
  // Leave room above for the sail, even at 200 px on a small display.
  const room = Math.max(0, p.floor - p.top - (kite ? 0.59 : 0) * p.height);
  const lift = ease(t, 1, 2.79) * (1 - ease(t, 5.91, 6.99));
  const dipAmount = kite ? 0.08 * (1 - gust(t)) : 0.28 + 0.31 * dip(t);
  const y =
    p.floor -
    room *
      lift *
      (1 - dipAmount - 0.034 * Math.sin(t * 4.1) * pulse(t, 1, 3.1, 6.91));
  return { x, y };
}
