import * as T from "three";
import type { Action } from "./motion";
import type { Moment } from "./personality";

export const moods = [
  "Happy",
  "Curious",
  "Sleepy",
  "Sad",
  "Pouting",
  "Surprised",
  "Proud",
] as const;
export type Mood =
  | (typeof moods)[number]
  | "Neutral"
  | "Giggling"
  | "Shy"
  | "Dizzy"
  | "Mischievous"
  | "Amazed"
  | "Sulky";
const shapes = [
  "blink_left",
  "blink_right",
  "eyes_wide",
  "eyes_happy",
  "brows_up",
  "brows_sad",
  "mouth_smile",
  "mouth_frown",
  "mouth_open",
  "pout",
  "cheeks_puff",
] as const;
type Shape = (typeof shapes)[number];
type Pose = Partial<
  Record<
    | Shape
    | "pitch"
    | "tilt"
    | "turn"
    | "earL"
    | "earR"
    | "lean"
    | "jaw"
    | "chest"
    | "tail"
    | "lift",
    number
  >
>;
const poses: Record<Mood, Pose> = {
  Neutral: {},
  Giggling: {
    eyes_happy: 1,
    mouth_open: 0.55,
    mouth_smile: 0.9,
    cheeks_puff: 0.38,
    earL: -0.17,
    earR: 0.17,
  },
  Shy: {
    blink_left: 0.44,
    blink_right: 0.44,
    brows_sad: 0.53,
    mouth_smile: 0.43,
    cheeks_puff: 0.62,
    turn: -0.19,
  },
  Dizzy: {
    eyes_wide: 1,
    brows_up: 0.66,
    mouth_open: 0.76,
    jaw: 0.09,
    earL: 0.25,
    earR: -0.18,
  },
  Mischievous: {
    blink_left: 0.88,
    blink_right: 0.13,
    mouth_smile: 0.97,
    brows_up: 0.37,
    earR: 0.24,
    earL: 0.14,
  },
  Amazed: {
    eyes_wide: 1,
    brows_up: 1,
    mouth_open: 0.94,
    earL: -0.35,
    earR: 0.35,
  },
  Sulky: {
    pout: 1,
    cheeks_puff: 1,
    mouth_frown: 0.72,
    brows_sad: 0.7,
    blink_right: 0.27,
    blink_left: 0.27,
    earL: 0.28,
    earR: -0.28,
  },
  Happy: {
    eyes_happy: 1,
    mouth_smile: 1,
    brows_up: 0.36,
    earL: -0.24,
    earR: 0.24,
    pitch: -0.07,
    lean: 0.09,
    lift: 0.064,
  },
  Curious: {
    eyes_wide: 0.89,
    brows_up: 0.85,
    earL: -0.32,
    earR: -0.06,
    tilt: 0.19,
    chest: 0.075,
  },
  Sleepy: {
    blink_left: 0.5,
    blink_right: 0.5,
    brows_sad: 0.28,
    earL: 0.18,
    earR: -0.18,
    pitch: 0.115,
  },
  Sad: {
    brows_sad: 1,
    mouth_frown: 1,
    earL: 0.23,
    earR: -0.23,
    pitch: 0.085,
    lean: -0.08,
    tail: 0.32,
    chest: 0.08,
  },
  Pouting: {
    pout: 1,
    cheeks_puff: 1,
    brows_sad: 0.45,
    turn: -0.45,
    tilt: -0.08,
    earL: 0.21,
    earR: -0.21,
  },
  Surprised: {
    eyes_wide: 1,
    brows_up: 1,
    mouth_open: 1,
    jaw: 0.105,
    earL: 0.39,
    earR: -0.39,
    pitch: -0.13,
    chest: -0.09,
  },
  Proud: {
    eyes_happy: 1,
    brows_up: 0.27,
    mouth_smile: 0.78,
    pitch: -0.26,
    earL: -0.17,
    earR: 0.17,
    chest: -0.065,
  },
};

export function moodFor(action: Action, t: number, moment?: Moment): Mood {
  switch (moment) {
    case "survey":
    case "peek":
    case "sniff":
      return "Curious";
    case "sneeze":
      return t > 0.96 ? "Surprised" : "Sleepy";
    case "doze":
      return t < 3.48 ? "Sleepy" : "Surprised";
    case "dance":
      return t < 2 ? "Happy" : "Proud";
    case "tumble":
    case "dizzy":
      return "Surprised";
    case "cuddle":
      return "Happy";
    case "pout":
      return "Pouting";
  }
  switch (action) {
    case "happy":
      return t < 1.35 ? "Happy" : t < 2.34 ? "Proud" : "Neutral";
    case "sad":
      return t < 2.62 ? "Sad" : "Neutral";
    case "sleep":
      return t < 2.3 || t > 11 ? "Sleepy" : "Neutral";
    case "picked_up":
      return t < 0.93 ? "Surprised" : "Curious";
    case "jump":
      return t < 0.35
        ? "Curious"
        : t < 1.25
          ? "Happy"
          : t < 1.99
            ? "Proud"
            : "Neutral";
    default:
      return "Neutral";
  }
}

// Resolve target names once. GLTFLoader can split a face by material,
// so different primitives may use different indices for the same shape.
export function faceRig(root: T.Object3D, random = Math.random) {
  const targets: { weights: number[]; index: number; name: Shape }[] = [];
  root.traverse((node) => {
    if (!(node instanceof T.Mesh) || !node.morphTargetInfluences) return;
    for (const name of shapes) {
      const index = node.morphTargetDictionary?.[name];
      if (index !== undefined)
        targets.push({ weights: node.morphTargetInfluences, index, name });
    }
  });
  if (!targets.length) return;
  const bone = (name: string) => root.getObjectByName(name);
  const head = bone("Head"),
    jaw = bone("Jaw"),
    ears = [bone("Ear_L"), bone("Ear_R")];
  const chest = bone("Chest"),
    lids = [bone("Eyelid_L"), bone("Eyelid_R")];
  const tail = [bone("Tail_04"), bone("Tail_05"), bone("Tail_06")];
  const arms = [bone("UpperArm_L"), bone("UpperArm_R")];
  const nodes = [head, jaw, ...ears, chest, ...lids, ...tail, ...arms]
    .filter((node): node is T.Object3D => !!node)
    .map((node) => ({
      node,
      q: node.quaternion.clone(),
      s: node.scale.clone(),
    }));
  const values: Pose = {},
    from: Pose = {};
  const keys = Array.from(
    new Set(Object.values(poses).flatMap((p) => Object.keys(p))),
  ) as (keyof Pose)[];
  const smooth = T.MathUtils.smoothstep;
  const waits: Partial<Record<Mood, Pose>> = {
    Sad: {
      brows_sad: 0.105,
      pitch: 0.195,
      lean: 0.21,
      chest: 0.225,
      tail: 0.34,
    },
    Surprised: { earL: 0.085, earR: 0.105, pitch: 0.1, jaw: 0.07, chest: 0.16 },
    Happy: { lift: 0.06, earL: 0.1, earR: 0.125, lean: 0.11 },
    Pouting: { turn: 0.135, tilt: 0.09 },
    Curious: { tilt: 0.09, earL: 0.11, earR: 0.135, chest: 0.17 },
    Neutral: { earL: 0.04, earR: 0.055, tail: 0.129 },
  };
  let current: Mood = "Neutral",
    elapsed = 0,
    blinkIn = 1.2 + random() * 3;
  return {
    apply(
      mood: Mood,
      dt: number,
      planted = false,
      resting = false,
      free = true,
      fatigue = 0,
      bounce = 0,
    ) {
      for (const { node, q, s } of nodes) {
        q.copy(node.quaternion);
        s.copy(node.scale);
      }
      if (current !== mood) {
        Object.assign(from, values);
        current = mood;
        elapsed = 0;

        if (mood === "Sleepy") blinkIn = 0.34;
      }
      elapsed += dt;

      const relief = mood === "Surprised" ? smooth(elapsed, 0.63, 1.07) : 0;
      const joy =
        mood === "Happy" ? Math.sin(Math.PI * smooth(elapsed, 0.05, 0.86)) : 0;
      for (const key of keys) {
        const delay = waits[mood]?.[key] ?? 0;
        let target = poses[mood][key] ?? 0;
        if (mood === "Surprised") {
          if (key === "earL" || key === "earR") {
            const raised = key === "earL" ? -0.29 : 0.29;
            target = T.MathUtils.lerp(
              raised,
              target,
              smooth(elapsed, 0.29, 0.54),
            );
          }
          target = T.MathUtils.lerp(
            target,
            key === "mouth_smile" ? 0.34 : 0,
            relief,
          );
        }
        if (key === "eyes_happy" && mood === "Happy")
          target *= 1 - smooth(elapsed, 0.66, 0.96);
        values[key] = T.MathUtils.lerp(
          from[key] ?? 0,
          target,
          smooth(elapsed - delay, 0, 0.25),
        );
      }
      const v = (key: keyof Pose) => values[key] ?? 0;
      const sleepy = current === "Sleepy";
      blinkIn -= dt;
      const span = sleepy ? 0.63 : 0.176 + 0.183 * fatigue;
      const blink =
        blinkIn < 0 ? Math.sin(Math.PI * Math.min(1, -blinkIn / span)) ** 2 : 0;
      if (blinkIn < -span) blinkIn = 2.15 + random() * 4;
      const yawn =
        sleepy && !resting
          ? Math.sin(
              Math.PI * T.MathUtils.clamp((elapsed - 0.35) / 1.47, 0, 1),
            ) ** 2
          : 0;
      // Convert keyed lid compression to one closure amount. Sum of the
      // competing eye shapes must never exceed one, even mid-transition.
      const happy = v("eyes_happy");
      const closure = lids.map((lid, i) => {
        const baked = lid
          ? T.MathUtils.clamp((1 - lid.scale.y) / 0.956, 0, 1)
          : 0;
        if (lid) lid.scale.y = 1;
        return (
          (1 - happy) *
          Math.max(
            baked,
            Math.min(1, happy * 1.95),
            blink,
            relief * (1 - smooth(elapsed, 1.06, 1.31)) * 0.62,
            v(i ? "blink_right" : "blink_left"),
          )
        );
      });
      const wide = Math.max(
        0,
        Math.min(v("eyes_wide"), 1 - happy - Math.max(...closure)),
      );
      const open = Math.max(v("mouth_open"), yawn);
      for (const { weights, index, name } of targets) {
        switch (name) {
          case "blink_left":
            weights[index] = closure[0];
            break;
          case "blink_right":
            weights[index] = closure[1];
            break;
          case "eyes_wide":
            weights[index] = wide;
            break;
          case "mouth_open":
            weights[index] = open;
            break;
          default:
            weights[index] = v(name);
        }
      }
      if (jaw) {
        // The exported yawn also has a skeletal fallback for simple viewers.
        if (jaw.scale.y > 1) jaw.scale.y = 1;
        jaw.rotateX(v("jaw") + 0.08 * yawn);
      }
      ears[0]?.rotateZ(v("earL"));
      ears[1]?.rotateZ(v("earR"));
      head?.rotateX(v("pitch") - 0.19 * yawn);
      head?.rotateY(v("turn"));
      head?.rotateZ(v("tilt"));
      const startle = mood === "Surprised" && free;
      const air = startle
        ? T.MathUtils.clamp((elapsed - 0.32) / 0.295, 0, 1)
        : 0;
      const recoil = 4 * air * (1 - air);
      if (!planted && !resting) {
        const lift = v("lift") + 0.055 * bounce;
        if (chest) chest.scale.y *= 1 + lift + 0.082 * joy + 0.065 * recoil;
        arms.forEach((arm, i) =>
          arm?.rotateZ(
            (i ? 1 : -1) * (lift * 2.1 + 0.39 * joy + 0.52 * recoil),
          ),
        );
        tail.forEach((node, i) => node?.rotateZ(v("tail") * (1 - i * 0.24)));
        chest?.rotateX(v("chest"));
        chest?.rotateZ(v("lean"));
      }
      return free
        ? {
            hop: 0.153 * recoil,
            squeeze: startle
              ? 0.05 * Math.exp(-(((elapsed - 0.279) / 0.062) ** 2)) +
                0.061 * Math.exp(-(((elapsed - 0.635) / 0.079) ** 2))
              : 0,
          }
        : undefined;
    },
    restore() {
      for (const { node, q, s } of nodes) {
        node.quaternion.copy(q);
        node.scale.copy(s);
      }
    },
  };
}
