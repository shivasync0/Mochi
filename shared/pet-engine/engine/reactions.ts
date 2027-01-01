import { MathUtils } from "three";
import type { Moment } from "./personality";

type Kind = Moment | "hop" | "spin" | "bow" | "wiggle";
export type Take = 0 | 1 | 2;
// Shuffle a three-take bag separately for each response. The first draw
// of a new bag cannot match the last draw of the old one.
export function reactions(random = Math.random) {
  const history = new Map<Kind, { left: Take[]; last?: Take }>();
  return {
    latency: () => 0.112 + 0.131 * random(),
    take(kind: Kind) {
      const bag = history.get(kind) ?? { left: [] };
      if (!bag.left.length) bag.left = [0, 1, 2];
      const options = bag.left.filter((x) => x !== bag.last);
      const take = options[Math.floor(random() * options.length)];
      bag.left.splice(bag.left.indexOf(take), 1);
      bag.last = take;
      history.set(kind, bag);
      return take;
    },
  };
}

export function tapMotion(move: number, t: number, take: Take) {
  const phase = MathUtils.clamp(t / [0.75, 0.82, 0.91][take], 0, 1);
  const smooth = MathUtils.smoothstep;
  const pulse = Math.sin(Math.PI * phase) ** 2;
  const sign = take === 1 ? -1 : 1;
  const wiggle = sign * Math.sin(phase * Math.PI * (3 + take)) * pulse;
  const roll = (move === 0 ? [0.108, 0.16, 0.19][take] : 0.036) * wiggle;
  const bow =
    move === 3
      ? [0.28, 0.36, 0.415][take] *
        Math.sin(Math.PI * smooth(phase, 0.04, 0.98)) ** 2
      : 0;
  const spin =
    move === 2
      ? sign * 2 * Math.PI * smooth(phase, 0.14, 1) -
        sign * 0.135 * Math.sin(Math.PI * smooth(phase, 0, 0.27))
      : 0;
  function arc(a: number, b: number) {
    const u = MathUtils.clamp((phase - a) / (b - a), 0, 1);
    return 4 * u * (1 - u);
  }
  const hop =
    move === 1
      ? arc(0.14, 0.51) * [0.115, 0.182, 0.145][take] +
        arc(0.59, 0.93) * [0.085, 0.11, 0.18][take]
      : 0;
  const squash =
    move === 1
      ? 0.042 * Math.sin(Math.PI * smooth(phase, 0, 0.155)) +
        0.062 * Math.sin(Math.PI * smooth(phase, 0.49, 0.615)) +
        0.035 * Math.sin(Math.PI * smooth(phase, 0.91, 1))
      : 0;
  return { phase, roll, bow, spin, hop, squash };
}
