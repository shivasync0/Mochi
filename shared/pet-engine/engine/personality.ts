import type { Take } from "./reactions";
import * as T from "three";

export const duration = {
  sniff: 2.3,
  survey: 3,
  sneeze: 2.25,
  doze: 4.5,
  dance: 3.2,
  dizzy: 4.45,
  tumble: 2.6,
  peek: 4,
  cuddle: 2.1,
  pout: 3.1,
} as const;
export type Moment = keyof typeof duration;
const tau = Math.PI * 2;
const smooth = T.MathUtils.smoothstep;
const pulse = (t: number, a: number, b: number, c: number) =>
  smooth(t, a, b) * (1 - smooth(t, b, c));

// A short layer over the current animation. Each change is undone after
// rendering, including changes to bones without an animation track.
export function expression(root: T.Group) {
  const get = (id: string) => root.getObjectByName(id);
  const head = get("Head"),
    chest = get("Chest"),
    jaw = get("Jaw");
  const sides = ["L", "R"];
  const lids = sides.map((s, i) => get("Eyelid_" + s) ?? get("Pupil" + i));
  const arms = sides.map(
    (s) => get("UpperArm_" + s) ?? get("Arm_" + s) ?? get("Wing_" + s),
  );
  const ears = sides.map((s) => get("Ear_" + s));
  const nodes = [head, chest, jaw, ...lids, ...ears, ...arms].filter(
    (n): n is T.Object3D => !!n,
  );
  const poses = nodes.map((n) => ({
    n,
    q: n.quaternion.clone(),
    s: n.scale.clone(),
  }));
  let active = false;
  return {
    restore() {
      if (!active) return;
      for (const { n, q, s } of poses) {
        n.quaternion.copy(q);
        n.scale.copy(s);
      }
      active = false;
    },
    apply(name: Moment, t: number, d: number, planted = false, take: Take = 1) {
      for (const p of poses) {
        p.q.copy(p.n.quaternion);
        p.s.copy(p.n.scale);
      }
      active = true;
      let pitch = 0,
        look = 0,
        tilt = 0,
        blink = 0,
        flick = 0,
        reach = 0,
        bend = 0;
      let yaw = 0,
        roll = 0,
        hop = 0,
        lean = 0,
        squish = 0,
        shift = 0;
      const k = pulse(t, 0, 0.36, duration[name]);
      const hold =
        smooth(t, 0, 0.45) *
        (1 - smooth(t, duration[name] - 0.65, duration[name]));
      switch (name) {
        case "sniff":
          pitch = hold * (0.26 + 0.055 * Math.sin(15 * t));
          look = d * 0.35 * Math.sin(t * 3) * hold;
          bend = 0.14 * hold;
          flick = 0.13 * hold * Math.sin(11 * t);
          break;
        case "survey":
          look =
            d * (0.62 * pulse(t, 0, 0.7, 1.6) - 0.54 * pulse(t, 1.3, 2.14, 3));
          tilt = -look * 0.35;
          pitch = -0.1 * hold;
          flick = 0.15 * pulse(t, 0.6, 0.68, 0.93);
          break;
        case "sneeze": {
          const inhale = pulse(t, 0.08, 0.78, 0.99);
          const burst = pulse(t, 0.81, 1.01, 1.29);
          const shock = pulse(t, 1.21, 1.4, 1.71);
          pitch = -0.27 * inhale + 0.51 * burst - 0.22 * shock;
          blink = 0.65 * inhale + burst;
          flick = -0.43 * burst + 0.26 * shock;
          squish = 0.14 * burst;
          hop = 0.21 * shock;
          reach = 1.1 * shock;
          tilt = 0.135 * pulse(t, 1.37, 1.73, 2.25);
          break;
        }
        case "doze": {
          const nod =
            pulse(t, 0.1, 1.4, 2.02) * 0.5 + pulse(t, 1.84, 3.35, 3.61);
          const jerk = pulse(t, 3.4, 3.65, 4.2);
          pitch = 0.43 * nod - 0.18 * jerk;
          blink = Math.min(1, 1.45 * nod) + pulse(t, 3.84, 3.93, 4.1);
          bend = 0.13 * nod;
          flick = 0.26 * jerk;
          reach = 0.46 * jerk;
          break;
        }
        case "cuddle":
          blink = hold;
          look = 0.16 * d * hold;
          pitch = -0.19 * hold;
          tilt = -0.29 * d * hold;
          lean = -0.095 * d * hold;
          flick = -0.22 * hold;
          reach = 0.22 * hold;
          break;
        case "pout":
          yaw = -d * 1.02 * smooth(t, 0.18, 0.79) * (1 - smooth(t, 2.21, 3.1));
          look = 0.31 * d * hold;
          pitch = 0.19 * hold;
          blink = 0.45 * hold;
          flick = -0.28 * hold;
          jaw?.rotateX(0.38 * hold);
          break;
        case "dance": {
          const beat = Math.sin(tau * t * 1.47);
          lean = 0.158 * beat * hold;
          hop = 0.18 * beat ** 2 * hold;
          squish = 0.08 * (1 - beat ** 2) * hold;
          reach = (1.13 + 0.62 * Math.cos(9.24 * t)) * hold;
          yaw = 0.38 * Math.sin(t * 5.4) * hold;
          tilt = -lean;
          blink = 0.73 * hold * beat ** 4;
          break;
        }
        case "dizzy": {
          const turn = smooth(t, 0, 2.8);
          const wobble = pulse(t, 2.52, 3.12, 4.45);
          yaw = tau * 2 * turn;
          look = 0.82 * pulse(t, 0, 1.1, 2.97);
          lean = 0.14 * look;
          tilt = wobble * 0.37 * Math.sin(10 * t);
          blink = wobble * Math.sin(7 * t) ** 2;
          yaw += wobble * 0.34 * Math.sin(t * 8);
          break;
        }
        case "tumble": {
          const flight = pulse(t, 0, 0.36, 0.8);
          const rollTime = smooth(t, 0.45, 1.48);
          roll = -d * tau * rollTime;
          hop = 0.24 * flight + 0.08 * Math.sin(rollTime * Math.PI);
          blink = pulse(t, 0.37, 0.79, 1.6);
          squish = 0.17 * pulse(t, 1.35, 1.54, 1.86);
          reach = 0.87 * flight;
          tilt = -0.26 * d * pulse(t, 1.55, 1.93, 2.6);
          break;
        }
        case "peek":
          shift =
            d * (2.82 * pulse(t, 0, 0.68, 1.59) + 1.64 * pulse(t, 1, 1.56, 4));
          lean = d * 0.22 * hold;
          look = -d * 0.29 * hold;
          tilt = d * 0.2 * k;
          break;
      }
      // Quiet, inquisitive and exuberant takes share contact timing but
      // have different accents, pauses, and recovery poses.
      const accent = take - 1;
      const late = pulse(
        t,
        duration[name] * 0.53,
        duration[name] * 0.72,
        duration[name] * 0.94,
      );
      switch (name) {
        case "sniff":
          pitch += 0.067 * hold * Math.sin((10 + accent * 4) * t);
          look += accent * d * 0.21 * late;
          break;
        case "survey":
          tilt += 0.115 * accent * hold;
          look += 0.21 * accent * late;
          break;
        case "sneeze":
          pitch *= 1 + 0.17 * accent;
          reach *= 1 + 0.21 * accent;
          flick += accent * 0.24 * late;
          break;
        case "doze":
          tilt = accent * 0.13 * hold;
          pitch += 0.09 * accent * late;
          break;
        case "dance":
          reach *= 1 + 0.22 * accent;
          lean += 0.064 * accent * hold * Math.cos(5.1 * t);
          break;
        case "dizzy":
          look *= 1 + 0.13 * accent;
          tilt += 0.19 * accent * late;
          break;
        case "tumble":
          reach *= 1 + 0.33 * accent;
          look += 0.25 * accent * d * late;
          break;
        case "peek":
          lean += d * accent * 0.095 * late;
          tilt += 0.112 * accent * hold;
          break;
        case "cuddle":
          tilt += 0.105 * d * accent * hold;
          pitch += accent * 0.11 * late;
          reach += 0.14 * accent * hold;
          break;
        case "pout":
          yaw *= 1 + accent * 0.22;
          tilt += 0.15 * accent * late;
          break;
      }
      head?.rotateX(pitch);
      head?.rotateY(look);
      head?.rotateZ(tilt);
      if (!planted) chest?.rotateX(bend);
      lids.forEach((l) => {
        if (l) l.scale.y *= 1 - 0.958 * Math.min(1, blink);
      });
      ears.forEach((ear, i) => ear?.rotateZ((i ? 1 : -1) * flick));
      arms.forEach((arm, i) => arm?.rotateZ((i ? 1 : -1) * reach));
      return { yaw, roll, hop, lean, squish, shift };
    },
  };
}
