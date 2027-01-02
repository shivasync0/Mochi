// Shared by the GLB exporter, stage travel and props. All times are seconds.
export const stories = {
  doodle: 6.8,
  window_hide_seek: 7.8,
  kite: 7.9,
  rain_cloud: 7.6,
  paper_plane: 7.9,
  ninja: 6.9,
};
export function ease(t: number, a: number, b: number) {
  const u = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return u * u * (3 - 2 * u);
}
export function pulse(t: number, a: number, b: number, c: number) {
  return ease(t, a, b) * (1 - ease(t, b, c));
}
export const penPhase = (t: number) => ease(t, 0.78, 3.95);
export function ink(u: number) {
  const a = 2 * Math.PI * u;
  return {
    x: 0.54 + 0.184 * Math.sin(a) ** 3,
    y:
      0.55 +
      0.012 *
        (13 * Math.cos(a) -
          5 * Math.cos(2 * a) -
          2 * Math.cos(3 * a) -
          Math.cos(4 * a)),
  };
}
export const gust = (t: number) => pulse(t, 3.02, 3.51, 4.76);
export const dip = (t: number) => pulse(t, 3.76, 4.74, 5.92);
export const invert = (t: number) => ease(t, 3.32, 3.54) - ease(t, 4.64, 4.96);
export const slip = (t: number) => pulse(t, 3.58, 4.06, 5.16);
