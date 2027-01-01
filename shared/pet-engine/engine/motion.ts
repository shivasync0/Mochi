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

function gazeLayer() {
  const gazeX = new Spring(1040, 61),
    gazeY = new Spring(940, 59);
  const neckX = new Spring(136, 22),
    neckY = new Spring(122, 21),
    torso = new Spring(59, 15);
  let dartAt = 0.6 + Math.random(),
    dartEnd = 0,
    dx = 0,
    dy = 0;
  return (t: number, dt: number, x: number, y: number, action: Action) => {
    if (t >= dartAt) {
      dx = (Math.random() - 0.5) * 0.91;
      dy = (Math.random() - 0.5) * 0.52;
      dartEnd = t + 0.14 + Math.random() * 0.5;
      dartAt = dartEnd + 0.82 + Math.random() * 3.1;
    }
    const awake = action !== "sleep";
    const tracking = (v: number, bias: number) =>
      awake ? T.MathUtils.clamp(v + (t < dartEnd ? bias : 0), -1, 1) : 0;
    const gx = gazeX.tick(tracking(x, dx), dt);
    const gy = gazeY.tick(tracking(y, dy), dt);
    const hx = neckX.tick(gx, dt),
      hy = neckY.tick(gy, dt);
    const body = torso.tick(hx, dt);
    return { gx, gy, hx, hy, body, speed: neckX.v };
  };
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
  const shoulders = ["UpperArm_L", "UpperArm_R"].map((k) =>
    root.getObjectByName(k),
  );
  const nodes = [
    head,
    chest,
    paw,
    ...shoulders,
    ...eyes,
    ...ears,
    ...tail,
  ].filter((n): n is T.Object3D => !!n);
  const base = nodes.map((n) => ({
    q: n.quaternion.clone(),
    p: n.position.clone(),
    s: n.scale.clone(),
  }));
  const aim = gazeLayer();
  const earspring = ears.map(() => new Spring(183, 14)),
    plume = tail.map(() => new Spring(90, 12));
  let dream = 0,
    kick = false,
    asleep = 0;
  let age = 0,
    phase = 0,
    breathRate = 1.97,
    breathTarget = 1.97;
  let earAt = 1 + Math.random() * 3;
  let calm = 0;
  return {
    restore() {
      nodes.forEach((n, i) => {
        n.quaternion.copy(base[i].q);
        n.position.copy(base[i].p);
        n.scale.copy(base[i].s);
      });
    },
    apply(
      _t: number,
      dt: number,
      x: number,
      y: number,
      action: Action,
      force: number,
      settled = false,
      load = 0,
    ) {
      nodes.forEach((n, i) => {
        base[i].q.copy(n.quaternion);
        base[i].p.copy(n.position);
        base[i].s.copy(n.scale);
      });
      // Time here is independent of the stride clock, even when travel pauses.
      age += dt;
      const t = age;
      calm += (Number(settled) - calm) * (1 - Math.exp(-dt * 3));
      if (phase >= 2 * Math.PI) {
        phase -= 2 * Math.PI;
        breathTarget = 1.62 + Math.random() * 0.75;
      }
      breathRate +=
        (breathTarget * (1 - 0.33 * calm) - breathRate) *
        (1 - Math.exp(-dt * 2));
      phase += dt * breathRate;
      const breath = Math.sin(phase) + 0.13 * Math.sin(phase * 2 - 0.5);
      // A scaling chest would move the planted forelegs in the walk.
      const supported = action === "walk" || (action === "sleep" && !settled);
      if (
        chest &&
        supported &&
        shoulders.every((arm) => arm?.parent === chest)
      ) {
        // Cancel the small ribcage expansion at the shoulder joints.
        // The inherited scale and the entire planted foreleg remain unchanged.
        const expansion = 1 + 0.012 * breath;
        chest.scale.multiplyScalar(expansion);
        for (const arm of shoulders) {
          arm?.position.divideScalar(expansion);
          arm?.scale.divideScalar(expansion);
        }
      }
      if (chest && !supported) {
        chest.scale.y *= 1 + (0.021 + 0.012 * calm) * breath;
        chest.scale.x *= 1 + 0.011 * breath;
        chest.scale.z *= 1 + 0.018 * breath;
      }
      if (head)
        head.position.y += (supported ? 0.009 : 0.017) * Math.sin(phase - 0.28);
      if (settled) {
        if (!asleep) {
          dream = t + 5 + 6 * Math.random();
          asleep = t;
        }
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
      if (t >= earAt) {
        if (!settled)
          earspring[Math.random() < 0.5 ? 0 : 1].v += 1.9 + Math.random() * 2;
        earAt = t + 1.67 + Math.random() * 4.9;
      }
      const { gx, gy, hx, hy, body, speed } = aim(t, dt, x, y, action);
      if (head) {
        head.rotateY(0.217 * hx);
        head.rotateX(0.133 * hy + 0.018 * Math.sin(phase - 0.34));
        head.rotateZ(-0.038 * body);
      }
      if (chest && !supported) {
        chest.rotateY(0.081 * body);
        chest.rotateZ(0.084 * load);
        chest.scale.y *= 1 - 0.048 * Math.abs(load);
      }
      for (const eye of eyes)
        if (eye) {
          eye.position.x += 0.044 * gx - 0.014 * hx;
          eye.position.y -= 0.032 * gy - 0.009 * hy;
        }
      ears.forEach((n, i) => {
        const flick = earspring[i].tick(
          (force - 0.18 * load) * 0.48 + speed * (i ? 0.014 : -0.012),
          dt,
        );
        n?.rotateZ(flick * (i ? -1 : 1));
      });
      const balance =
        (1 - calm) *
        (0.043 * Math.sin(0.91 * t + 0.28 * Math.sin(phase)) +
          0.022 * Math.sin(2.31 * t));
      let bend = (force - 0.21 * load) * 0.23 + speed * 0.013 + balance;
      tail.forEach((n, i) => {
        bend = plume[i].tick(bend, dt);
        n?.rotateY(T.MathUtils.clamp(bend, -0.085, 0.085));
        n?.rotateZ(
          (1 - calm) *
            0.018 *
            Math.sin(1.61 * t - i * 0.49 + 0.4 * Math.sin(phase)),
        );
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
    if (n.name.startsWith("Pupil") || /^Eye_[LR]$/.test(n.name)) eyes.push(n);
  });
  const aim = gazeLayer();
  const origins = eyes.map((eye) => eye.position.clone());
  // The idle poses key these axes every frame. Use only the parts the pet has.
  const trailing: {
    node: T.Object3D;
    spring: Spring;
    side: number;
    gain: number;
  }[] = [];
  body?.traverse((node) => {
    if (!/^(Antenna|Ear_[LR]|Tail|Gill[1-6]|Wing_[LR])$/.test(node.name))
      return;
    const tail = node.name === "Tail";
    const wing = node.name.startsWith("Wing");
    trailing.push({
      node,
      spring: tail ? new Spring(64, 11) : new Spring(135, 15),
      side: Math.sign(node.position.x) || 1,
      gain: tail ? 0.032 : wing ? 0.009 : 0.017,
    });
  });
  let twitchAt = 1 + Math.random() * 3;
  const gait = body && head ? steps(body, head) : undefined;
  if (body?.getObjectByName("Front_L")) pet.stride = 1;
  let bob = 0,
    restWeight = 0,
    blink = 0;
  return (
    action: Action,
    t: number,
    clock: number,
    dt: number,
    x: number,
    y: number,
    realTime = t,
    load = 0,
    bounce = 0,
    yawning = false,
  ) => {
    if (!head || !body) return;
    const gaze = aim(clock, dt, x, y, action);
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
        0.11 * picked * Math.sin(5 * t) +
        0.066 * load -
        body.rotation.z);
    body.scale.x = 1 + squash * 0.53 + 0.072 * sleep;
    body.scale.y *=
      1 -
      0.035 * Math.abs(load) -
      0.17 * sleep -
      0.1 * sit -
      squash +
      0.055 * jump;

    gait?.(
      circling || action === "walk",
      circling ? (t - 2) / 0.9 : t / 1.2,
      walk,
      dt,
      sleep,
      picked,
      joy + reach,
      0.07 * gaze.body * (1 - sleep),
    );
    if (clock >= twitchAt && trailing.length) {
      const detail = trailing[Math.floor(Math.random() * trailing.length)];
      if (!bed) detail.spring.v += detail.side * (1.1 + Math.random() * 1.8);
      twitchAt = clock + 1.8 + Math.random() * 4.2;
    }
    for (const { node, spring, side, gain } of trailing) {
      node.rotation.z += spring.tick(
        -gain * gaze.speed - side * 0.095 * load,
        dt,
      );
    }
    body.rotation.y +=
      4 * Math.PI * T.MathUtils.smoothstep(t, 2, 9.2) * Number(bed);
    body.scale.y *=
      1 - 0.075 * sleep + 0.022 * sleep * Math.sin(1.54 * t) + 0.043 * reach;
    head.rotation.x -= 0.25 * reach;
    head.rotation.z += 0.075 * dream;
    head.rotation.x -= 0.07 * bounce;
    body.scale.y += 0.027 * bounce;
    if (yawning) head.rotation.x += 0.15;
    eyes.forEach((eye, i) => {
      eye.position.x = origins[i].x + 0.04 * gaze.gx - 0.013 * gaze.hx;
      eye.position.y = origins[i].y - 0.032 * gaze.gy + 0.01 * gaze.hy;
    });
    head.rotation.x += 0.37 * sleep + 0.23 * sad + 0.12 * gaze.hy;
    head.rotation.y += 0.25 * gaze.hx;
    head.rotation.z += 0.16 * sleep - 0.1 * sad;
    blink +=
      damping *
      (Math.max(
        sleep,
        stretch,
        yawning ? 0.65 : 0,
        rise ? 0.93 * Math.exp(-(((restWeight - 0.25) / 0.055) ** 2)) : 0,
      ) -
        blink);
    eyes.forEach((n) => (n.scale.y *= 1 - 0.95 * blink));
  };
}
