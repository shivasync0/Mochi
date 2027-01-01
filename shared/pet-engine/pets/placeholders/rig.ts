import * as T from "three";
import { group, oval, cord } from "./shapes.ts";
import { coat } from "./fur.ts";
export { T, group, oval, cord, coat };
export const sides = [-1, 1];
export function rig(standingHeight: number) {
  const root = new T.Group(),
    body = group(root, 0, 0, 0),
    head = group(body, 0, 2, 0);
  root.userData.standingHeight = standingHeight;
  head.name = "Head";
  const eyes: T.Group[] = [];
  function eye(x: number, y: number, z: number, size: number, iris: number) {
    const pivot = group(head, x, y, z);
    pivot.name = "Pupil" + eyes.length;
    eyes.push(pivot);
    pivot.scale.setScalar(size);
    pivot.rotation.y = x * 0.32;
    oval(pivot, 0x261422, [0, 0, 0], [1, 1.11, 0.45]);
    const glass = oval(pivot, iris, [0, -0.04, 0.12], [0.9, 0.99, 0.45]);
    glass.material.roughness = 0.26;
    oval(
      pivot,
      0x100d21,
      [-Math.sign(x) * 0.05, 0.09, 0.27],
      [0.75, 0.82, 0.39],
    ).material.roughness = 0.19;
    for (const [u, v, r] of [
      [-0.31, 0.41, 0.225],
      [0.33, 0.16, 0.098],
      [-0.14, -0.64, 0.048],
    ]) {
      oval(
        pivot,
        0xffffff,
        [u, v, 0.63],
        [r, r, 0.06],
        16,
      ).material.emissive.setHex(0xfff9ed);
    }
    return pivot;
  }
  function blush(s: number, z: number, c = 0xff7381) {
    const cheek = oval(head, c, [s * 0.717, -0.277, z], [0.147, 0.062, 0.037]);
    cheek.rotation.y = s * 0.52;
  }
  function idle(
    speed: number,
    motion: (t: number, wave: number, blink: number) => void,
  ) {
    let next = 1.1 + Math.random() * 2;
    return {
      root,
      update(t: number, _dt?: number, fatigue = 0) {
        const wave = Math.sin(t * speed + 0.34 * Math.sin(0.57 * t));
        body.scale.y = 1 + 0.015 * wave;
        head.rotation.set(
          -0.04 + 0.022 * wave,
          0.12 * Math.sin(t * 0.79),
          0.055 * Math.sin(t * 1.07),
        );
        const span = 0.22 + 0.18 * fatigue;
        if (t > next + span) next = t + 2 + Math.random() * 4;
        const blink =
          1 -
          0.96 *
            Math.sin(Math.PI * T.MathUtils.clamp((t - next) / span, 0, 1)) ** 2;
        for (const e of eyes) e.scale.y = e.scale.x * blink;
        motion(t, wave, blink);
      },
    };
  }
  return { root, body, head, eye, blush, idle };
}
export function fluff(
  m: ReturnType<typeof oval>,
  color: number,
  n = 4300,
  length = 0.047,
) {
  coat(m, () => new T.Color(color), n, length);
  return m;
}
export function smile(parent: T.Object3D, z: number, y = -0.29) {
  cord(
    parent,
    0x431829,
    0.018,
    [-0.142, y, z],
    [0, y - 0.07, z + 0.018],
    [0.142, y, z],
  );
}
export function gem(
  parent: T.Object3D,
  x: number,
  y: number,
  z: number,
  c: number,
) {
  const cut = oval(parent, c, [x, y, z], [0.09, 0.09, 0.065], 16);
  cut.material.emissive.setHex(c).multiplyScalar(0.42);
  cut.material.roughness = 0.22;
  return cut;
}
