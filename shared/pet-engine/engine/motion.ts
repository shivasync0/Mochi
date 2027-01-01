import { steps } from "./steps.ts";
import * as T from "three";
import type { Companion } from "./renderer";
export type Action = Parameters<NonNullable<Companion["play"]>>[0];
export class Spring {
  x = 0;
  v = 0;
  private stiffness: number;
  private drag: number;
  constructor(stiffness = 100, drag = 15) {
    this.stiffness = stiffness;
    this.drag = drag;
  }
  tick(target: number, dt: number) {
    const steps = Math.max(1, Math.ceil(dt * 120));
    for (let i = 0; i < steps; i++) {
      this.v +=
        ((this.stiffness * (target - this.x) - this.drag * this.v) * dt) /
        steps;
      this.x += (this.v * dt) / steps;
    }
    return this.x;
  }
}

// Add offsets after each mixer sample. Restore them before the next sample so
// unkeyed bones and held poses can never integrate an offset twice.
export function follow(root: T.Object3D) {
  const head = root.getObjectByName("Head");
  const eyes = ["Eye_L", "Eye_R"].map((n) => root.getObjectByName(n));
  const ears = ["Ear_L", "Ear_R"].map((n) => root.getObjectByName(n));
  const tail = Array.from({ length: 7 }, (_, i) =>
    root.getObjectByName("Tail_0" + (i + 1)),
  );
  const chest = root.getObjectByName("Chest");
  const paw = root.getObjectByName("Foot_L");
  const nodes = [head, chest, paw, ...eyes, ...ears, ...tail].filter(
    (n): n is T.Object3D => !!n,
  );
  const base = nodes.map((n) => ({
    q: n.quaternion.clone(),
    p: n.position.clone(),
    s: n.scale.clone(),
  }));
  const gazeX = new Spring(115, 21),
    gazeY = new Spring(115, 21);
  const ear = new Spring(190, 11),
    plume = tail.map(() => new Spring(90, 12));
  let dream = 0,
    kick = false,
    asleep = 0;
  let next = 1.3,
    glance = 0,
    until = 0;
  return {
    restore() {
      nodes.forEach((n, i) => {
        n.quaternion.copy(base[i].q);
        n.position.copy(base[i].p);
        n.scale.copy(base[i].s);
      });
    },
    apply(
      t: number,
      dt: number,
      x: number,
      y: number,
      action: Action,
      force: number,
      settled = false,
    ) {
      nodes.forEach((n, i) => {
        base[i].q.copy(n.quaternion);
        base[i].p.copy(n.position);
        base[i].s.copy(n.scale);
      });
      if (settled) {
        if (!asleep) {
          dream = t + 5 + 6 * Math.random();
          asleep = t;
        }
        const breath = Math.sin((t - asleep) * 1.48);
        if (chest) chest.scale.y *= 1 + 0.037 * breath;
        if (head) head.position.y += 0.024 * breath;
        const phase = t - dream;
        if (phase >= 0) {
          const pulse = Math.sin(phase * 19) * Math.exp(-phase * 5);
          if (kick) paw?.rotateX(0.54 * pulse);
          else ears[1]?.rotateZ(0.43 * pulse);
          if (phase > 1) {
            kick = !kick;
            dream = t + 7 + Math.random() * 13;
          }
        }
      } else asleep = 0;
      if (t > next) {
        glance = (Math.random() - 0.5) * 0.82;
        until = t + 0.45 + Math.random() * 0.65;
        next = until + 2 + Math.random() * 4;
        if (action === "idle") ear.v += Math.random() < 0.5 ? -1.9 : 1.9;
      }
      const awake = action !== "sleep";
      const gx = gazeX.tick(
        awake
          ? T.MathUtils.clamp(
              x + (action === "idle" && t < until ? glance : 0),
              -1,
              1,
            )
          : 0,
        dt,
      );
      const gy = gazeY.tick(awake ? T.MathUtils.clamp(y, -1, 1) : 0, dt);
      if (head) {
        head.rotateY(0.23 * gx);
        head.rotateX(0.145 * gy);
      }
      for (const eye of eyes)
        if (eye) {
          eye.position.x += 0.037 * gx;
          eye.position.y -= 0.029 * gy;
        }
      const flick = ear.tick(force * 0.42 + 0.002 * gazeX.v, dt);
      ears.forEach((n, i) => n?.rotateZ(flick * (i ? -1 : 1)));
      let bend = force * 0.32 + gazeX.v * 0.008;
      tail.forEach((n, i) => {
        bend = plume[i].tick(bend, dt);
        n?.rotateY(T.MathUtils.clamp(bend, -0.085, 0.085));
      });
    },
  };
}

// The other five pets still use their procedural rigs.
export function posePreview(pet: Companion) {
  const head = pet.root.getObjectByName("Head");
  const body = head?.parent;
  const eyes: T.Object3D[] = [];
  head?.traverse((n) => {
    if (n.name.startsWith("Pupil")) eyes.push(n);
  });
  const gait = body && head ? steps(body, head) : undefined;
  if (body?.getObjectByName("Front_L")) pet.stride = 1;
  let bob = 0,
    glance = 0;
  let restWeight = 0;
  let next = 1,
    idle = 0,
    blink = 0;
  return (
    action: Action,
    t: number,
    clock: number,
    dt: number,
    x: number,
    y: number,
    realTime = t,
  ) => {
    if (!head || !body) return;
    if (clock > next) {
      idle = Math.random() - 0.5;
      next = clock + 1.4 + Math.random() * 3.6;
    }
    const mix = T.MathUtils.smoothstep(realTime, 0, 0.25);
    const bed = action === "sleep";
    const circling = bed && t > 2 && t < 9.2;
    const stretch = bed && t < 2 ? Math.sin((t * Math.PI) / 2) ** 2 : 0;
    const rise = !bed && restWeight > 0;
    restWeight = T.MathUtils.clamp(
      restWeight +
        dt * (bed && t > 9.2 ? 0.58 : rise && action === "idle" ? -0.48 : -4),
      0,
      1,
    );
    const sleep = T.MathUtils.smoothstep(restWeight, 0, 1);
    const dream =
      bed && t > 11
        ? Math.exp(-((((t - 12) % 12) - 6) ** 2) / 0.1) * Math.sin(20 * t)
        : 0;
    const reach = rise ? Math.sin(restWeight * Math.PI) ** 2 : stretch;
    const sit = action === "sit" ? T.MathUtils.smoothstep(t, 0, 0.9) : 0;
    const circle = circling
      ? T.MathUtils.smoothstep(t, 2, 2.4) *
        (1 - T.MathUtils.smoothstep(t, 8.8, 9.2))
      : 0;
    const walk = circling ? circle : action === "walk" ? mix : 0;
    const picked = action === "picked_up" ? mix : 0;
    const jump =
      action === "jump" ? Math.max(0, 1 - ((t - 0.64) / 0.32) ** 2) : 0;
    const squash =
      action === "jump"
        ? 0.17 * Math.exp(-(((t - 0.21) / 0.12) ** 2)) +
          0.12 * Math.exp(-(((t - 1) / 0.095) ** 2))
        : 0;
    const wave = Math.sin(5.236 * t);
    const joy = action === "happy" ? mix * Math.sin(8 * t) : 0;
    const sad = action === "sad" ? mix : 0;
    const damping = 1 - Math.exp(-dt * 15);
    bob +=
      damping *
      (0.31 * picked +
        0.44 * jump +
        0.055 * walk * wave ** 2 +
        0.13 * joy ** 2 -
        bob);
    body.position.y = bob;
    body.rotation.z +=
      damping *
      (0.083 * wave * walk +
        0.1 * joy +
        0.11 * picked * Math.sin(5 * t) -
        body.rotation.z);
    body.scale.x = 1 + squash * 0.53 + 0.072 * sleep;
    body.scale.y *= 1 - 0.17 * sleep - 0.1 * sit - squash + 0.055 * jump;

    gait?.(
      circling || action === "walk",
      circling ? (t - 2) / 0.9 : t / 1.2,
      walk,
      dt,
      sleep,
      picked,
      joy + reach,
    );
    body.rotation.y +=
      4 * Math.PI * T.MathUtils.smoothstep(t, 2, 9.2) * Number(bed);
    body.scale.y *=
      1 - 0.075 * sleep + 0.022 * sleep * Math.sin(1.54 * t) + 0.043 * reach;
    head.rotation.x -= 0.25 * reach;
    head.rotation.z += 0.075 * dream;
    glance += damping * ((action === "idle" ? idle : 0) - glance);
    head.rotation.x += 0.37 * sleep + 0.23 * sad + 0.12 * y * (1 - sleep);
    head.rotation.y += (0.25 * x + 0.08 * glance) * (1 - sleep);
    head.rotation.z += 0.16 * sleep - 0.1 * sad;
    blink +=
      damping *
      (Math.max(
        sleep,
        stretch,
        rise ? 0.93 * Math.exp(-(((restWeight - 0.25) / 0.055) ** 2)) : 0,
      ) -
        blink);
    eyes.forEach((n) => (n.scale.y *= 1 - 0.95 * blink));
  };
}
