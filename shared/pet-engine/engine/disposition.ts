import type { Action } from "./motion";
import type { Moment } from "./personality";

// Ephemeral, per companion. No wall-clock history or interaction log.
export function disposition() {
  let energy = 0.81,
    joy = 0.26,
    target = 0.26;
  let nextYawn = 0,
    yawn = 0;
  const approach = (from: number, to: number, dt: number, seconds: number) =>
    from + (to - from) * (1 - Math.exp(-dt / seconds));
  return {
    event(kind: Moment | "tap") {
      if (kind === "pout") target = 0;
      if (kind === "tap") target = Math.min(1, target + 0.22);
      if (kind === "dance" || kind === "cuddle") target = 1;
    },
    tick(dt: number, action: Action, available: boolean, random = Math.random) {
      const asleep = action === "sleep";
      energy = approach(
        energy,
        asleep ? 1 : 0.065,
        dt,
        asleep ? 24 : action === "walk" ? 104 : 205,
      );
      target = approach(target, 0.26, dt, 52);
      joy = approach(joy, target, dt, 2.8);
      nextYawn -= dt;
      yawn = Math.max(0, yawn - dt);
      if (!available) yawn = 0;
      if (available && energy < 0.39 && nextYawn <= 0) {
        yawn = 2.17;
        nextYawn = 36 + random() * 43;
      }
      return yawn > 0;
    },
    get fatigue() {
      return Math.min(1, Math.max(0, (0.66 - energy) / 0.49));
    },
    get delight() {
      return Math.max(0, (joy - 0.33) / 0.67);
    },
    get pace() {
      return 1 - 0.31 * this.fatigue + 0.085 * this.delight;
    },
  };
}
