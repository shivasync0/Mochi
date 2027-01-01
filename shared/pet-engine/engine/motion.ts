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
  const feet = ["Step_L", "Step_R"].map((name) => body?.getObjectByName(name));
  const inverse = new T.Matrix4(),
    offset = new T.Matrix4(),
    rest = new T.Matrix4();
  let glance = 0;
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
  ) => {
    if (!head || !body) return;
    if (clock > next) {
      idle = Math.random() - 0.5;
      next = clock + 1.4 + Math.random() * 3.6;
    }
    const mix = T.MathUtils.smoothstep(t, 0, 0.25);
    const sleep = action === "sleep" ? T.MathUtils.smoothstep(t, 0, 1.25) : 0;
    const sit = action === "sit" ? T.MathUtils.smoothstep(t, 0, 0.9) : 0;
    const walk = action === "walk" ? mix : 0;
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
    body.position.y +=
      damping *
      (0.31 * picked +
        0.44 * jump +
        0.055 * walk * wave ** 2 +
        0.13 * joy ** 2 -
        body.position.y);
    body.rotation.z +=
      damping *
      (0.083 * wave * walk +
        0.1 * joy +
        0.11 * picked * Math.sin(5 * t) -
        body.rotation.z);
    body.scale.x = 1 + squash * 0.53;
    body.scale.y *= 1 - 0.17 * sleep - 0.1 * sit - squash + 0.055 * jump;

    // Cancel the torso's bob during contact. The return arc advances
    // one full stride relative to the moving ground in half a cycle.
    if (walk) {
      body.updateMatrix();
      inverse.copy(body.matrix).invert();
    }
    feet.forEach((foot, i) => {
      if (!foot) return;
      if (walk) {
        const phase = (t / 1.2 + i * 0.5) % 1;
        const swing = Math.max(0, 2 * phase - 1);
        offset.makeTranslation(
          0,
          0.13 * Math.sin(Math.PI * swing) ** 2,
          0.15 - 0.6 * phase + 0.6 * T.MathUtils.smoothstep(swing, 0, 1),
        );
        foot.matrixAutoUpdate = false;
        foot.matrix.multiplyMatrices(inverse, offset);
      } else if (foot.matrixAutoUpdate) return;
      const weight = walk || 1 - mix;
      const values = foot.matrix.elements;
      for (let k = 0; k < 16; k++)
        values[k] = T.MathUtils.lerp(rest.elements[k], values[k], weight);
      foot.matrixWorldNeedsUpdate = true;
      if (!weight) foot.matrixAutoUpdate = true;
    });
    glance += damping * ((action === "idle" ? idle : 0) - glance);
    head.rotation.x += 0.37 * sleep + 0.23 * sad + 0.12 * y * (1 - sleep);
    head.rotation.y += (0.25 * x + 0.08 * glance) * (1 - sleep);
    head.rotation.z += 0.16 * sleep - 0.1 * sad;
    blink += damping * (sleep - blink);
    eyes.forEach((n) => (n.scale.y *= 1 - 0.95 * blink));
  };
}
