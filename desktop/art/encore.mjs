import { story } from "./stories.mjs";
import { stories } from "../src/beats.ts";
import * as T from "three";
import { sides, tailNames } from "./skin.mjs";
import { curl } from "./rest.mjs";

// Positions are in skeleton space. Bake these performances at export, never
// transform a rendered portrait or rename an unrelated animation at runtime.
export const lengths = {
  wave: 3.1,
  study: 5,
  pillow_fort: 7.2,
  balloon_leaf: 8,
  chai_stall: 7.5,
  climb: 7,
  perch: 6,
  juggle: 5.6,
  catch_leaf: 4.6,
  flail: 1.2,
  wobble: 2.4,
  giggle: 2.2,
  shy: 2.6,
  mischievous: 2.5,
  amazed: 2.4,
  sulky: 3.8,
  proud: 2.75,
  belly_up: 3.2,
  tail_hug: 3.4,
  sitting_nap: 3.6,
  ...stories,
};

export function encore(b, name, t, plant) {
  if (Object.hasOwn(stories, name)) return story(b, name, t, plant);
  const end = lengths[name],
    u = t / end;
  const ease = (a, c) => T.MathUtils.smoothstep(t, a, c);
  const beat = (a, p, c) => ease(a, p) * (1 - ease(p, c));
  const w = ease(0, 0.38) * (1 - ease(end - 0.47, end)),
    wave = Math.sin(Math.PI * 2 * u);
  const air = name === "balloon_leaf",
    fort = name === "pillow_fort",
    tea = name === "chai_stall";
  const shake = name === "flail",
    dizzy = name === "wobble",
    climb = name === "climb";
  const sit = name === "perch" || name === "sitting_nap",
    nap = name === "sitting_nap";
  const belly = name === "belly_up",
    hug = name === "tail_hug";
  const roll = ease(0.64, 2.84),
    nod = ease(1.18, 3.3);
  const laugh = name === "giggle" ? w * (0.5 + 0.5 * Math.sin(19 * t)) : 0;
  const shy = name === "shy" ? w : 0,
    proud = name === "proud" ? w : 0;
  const sulk = name === "sulky" ? w : 0,
    trick = name === "mischievous" ? w : 0;
  const wow = name === "amazed" ? beat(0.15, 0.55, 2.35) : 0;
  const goodbye = name === "wave" ? w : 0;
  const reading = name === "study" ? ease(0.1, 1.36) : 0;
  const bounce = air ? beat(0.25, 0.73, 1.25) + beat(6.42, 6.85, 7.45) : 0;
  const collapse = fort ? beat(3.9, 4.48, 6.35) : 0;
  const wobble = dizzy ? Math.sin(t * 10) * w * (1 - u) : 0;
  const catchIt = climb ? beat(4.88, 5.24, 6.04) : 0;
  const flurry = shake ? Math.sin(6 * Math.PI * u) : 0;
  const lean = tea
    ? 0.42 * beat(1.3, 2.5, 3.55) + 0.26 * beat(4.05, 4.6, 5.15)
    : 0;
  const sitDown = nap
    ? ease(0.12, 1.82)
    : sit
      ? w
      : belly
        ? ease(0.1, 1.4)
        : reading;
  const crouch =
    0.22 * bounce +
    0.35 * collapse +
    0.075 * laugh +
    0.1 * trick +
    0.085 * shy +
    0.07 * lean;
  b.Hips.position.y = 0.913 - crouch - 0.26 * sitDown;
  b.Spine.rotation.set(
    0.48 * collapse + 0.25 * shy + 0.07 * laugh + lean - 0.1 * proud,
    -0.48 * sulk,
    0.24 * wobble,
  );
  b.Chest.rotation.z = 0.11 * flurry + 0.14 * trick;
  b.Chest.scale.y = 1 - 0.16 * collapse + 0.055 * proud + 0.04 * wow;
  b.Head.rotation.set(
    0.27 * shy + 0.18 * sulk - 0.21 * proud - 0.22 * wow - 0.12 * laugh,
    0.4 * trick - 0.43 * sulk,
    0.21 * shy + 0.27 * wobble + 0.1 * flurry,
  );
  b.Jaw.rotation.x = 0.24 * wow + 0.2 * laugh + 0.16 * catchIt;
  if (goodbye) {
    b.Spine.rotation.z = 0.13 * goodbye;
    b.Head.rotation.z = -0.21 * goodbye;
    b.Head.rotation.x = 0.1 * beat(1.95, 2.34, 2.82);
    b.Chest.scale.y += 0.03 * goodbye * Math.sin(9 * t);
  }
  if (reading) {
    b.Head.rotation.x = 0.22 * reading - 0.18 * beat(0.3, 0.72, 1.46);
    b.Head.rotation.y = 0.13 * reading * Math.sin(3.7 * t);
    b.Spine.rotation.x = 0.07 * reading;
  }
  if (fort) {
    b.Head.rotation.y = 0.4 * w * Math.sin(3.2 * t);
    b.Head.rotation.x = 0.18 * collapse - 0.29 * beat(2.62, 3.76, 4.32);
  } else if (air) {
    b.Head.rotation.x =
      -0.25 * beat(0.2, 1.5, 3.1) + 0.31 * beat(3.1, 3.84, 5.4);
    b.Spine.rotation.z = 0.13 * w * Math.sin(3 * t);
  } else if (tea) {
    b.Head.rotation.y = 0.48 * beat(2.68, 4, 5.26);
    b.Head.rotation.x = 0.18 * lean - 0.2 * beat(4.9, 5.44, 6.7);
    b.Jaw.rotation.x = 0.11 * beat(4.7, 5.29, 6.3);
  } else if (climb) {
    b.Head.rotation.x = -0.34 * w + 0.58 * catchIt;
    b.Spine.rotation.z = 0.11 * Math.sin(9 * t) * w - 0.25 * catchIt;
  } else if (name === "catch_leaf" || name === "juggle") {
    b.Head.rotation.x = -0.28 * w;
    b.Head.rotation.y =
      0.33 * w * Math.sin(t * (name === "juggle" ? Math.PI * 2 : 3));
  }
  if (nap) {
    b.Neck.rotation.x = 0.36 * nod;
    b.Head.rotation.z = 0.22 * nod;
  }
  if (belly) {
    b.Root.position.set(-0.18 * roll, 0.23 * roll, 0.42 * roll);
    b.Hips.rotation.order = "YXZ";
    b.Hips.rotation.set(-1.46 * roll, 1.17 * roll, 0.04 * roll);
    b.Neck.rotation.x = 0.48 * roll;
  }
  if (shake) b.Root.position.y = 0.46;
  if (dizzy) b.Head.rotation.z += 0.1 * w * Math.cos(9 * t);
  for (const [s, d] of sides) {
    const arm = b["UpperArm_" + s],
      elbow = b["LowerArm_" + s],
      hand = b["Paw_" + s];
    const stride = Math.sin(t * 9 + d * 1.57);
    let raise =
      shy * 1.07 + proud * 0.36 + wow * 0.67 + trick * (d > 0 ? 0.96 : 0.18);
    let spread = wow * 0.49 + sulk * 0.27;
    if (fort)
      raise =
        1.35 * (d > 0 ? beat(0.28, 1.22, 1.94) : beat(1.25, 2.18, 2.88)) +
        1.57 * beat(2.44, 3.45, 4.6) +
        1.14 * collapse;
    if (air)
      raise =
        (d > 0 ? 2.46 : 1.14) * beat(0.04, 1.46, 3.86) +
        2.32 * beat(3.4, 4.22, 7.14);
    if (tea)
      raise =
        d > 0
          ? 1.57 * beat(0.9, 2.55, 3.21) + 1.22 * beat(3, 4.27, 5.47)
          : 0.91 * beat(0.58, 2.24, 3.62) + 1.48 * beat(5.08, 5.45, 6.42);
    if (climb) {
      raise = w * (2.35 + 0.44 * stride) - catchIt * (d > 0 ? 1.85 : 0);
      spread = 0.54 * w;
    }
    if (shake) {
      raise = 0.53 + 0.68 * Math.sin(6 * Math.PI * u + d);
      spread = 1 + 0.67 * Math.sin(8 * Math.PI * u + d);
    }
    if (dizzy) spread = w * (1.24 + d * 0.32 * Math.sin(8 * t));
    if (name === "juggle")
      raise = w * (0.87 + d * 0.73 * Math.sin(2 * Math.PI * t));
    if (name === "catch_leaf")
      raise =
        w * (1.02 + d * 0.59 * Math.sin(3 * t)) + 1.4 * beat(2.96, 3.29, 4.3);
    arm.rotation.set(-raise - 0.42 * roll * Number(belly), 0, d * spread);
    elbow.rotation.x = -0.64 * shy - 0.35 * trick - 0.24 * sulk - 0.17 * laugh;
    hand.rotation.z = d * (0.26 * raise + 0.42 * flurry + 0.24 * laugh);
    if (goodbye && d > 0) {
      arm.rotation.set(-0.58 * goodbye, 0, 1.94 * goodbye);
      elbow.rotation.z = goodbye * (0.74 + 0.49 * Math.sin(9 * t));
      hand.rotation.z = 0.39 * goodbye * Math.sin(9 * t - 0.92);
    }
    if (reading) {
      const fit = beat(0.14, 0.92, 1.75);
      arm.rotation.x = -1.42 * fit - 0.53 * reading;
      elbow.rotation.x = -0.65 * fit - 0.5 * reading;
      hand.rotation.z = d * 0.35 * fit;
    }
    b["Ear_" + s].rotation.z =
      d *
      (0.15 * wow -
        0.34 * sulk -
        0.24 * shy -
        0.23 * collapse +
        0.1 * laugh +
        0.14 * flurry);
    if (dizzy) b["Eye_" + s].rotation.z = Math.PI * 6 * u;
    if (nap || belly) b["Eyelid_" + s].scale.y = 1 - 0.96 * nod;
    if (climb || shake || sit || belly || air || reading) {
      const leg = b["UpperLeg_" + s],
        knee = b["LowerLeg_" + s];
      const swing = shake
        ? Math.sin(6 * Math.PI * u + d)
        : climb
          ? stride * w
          : air
            ? Math.sin(t * 5 + d) * w
            : 0;
      leg.rotation.x =
        -1.36 * sitDown - 0.39 * swing - 0.56 * roll * Number(belly);
      knee.rotation.x =
        0.36 * swing +
        0.78 * sitDown +
        (name === "perch" ? 0.48 * d * Math.sin(t * 4) * w : 0);
      b["Foot_" + s].rotation.x = -0.74 * sitDown + 0.18 * swing;
    } else plant(b, s, new T.Vector3(0.41 * d, 0.2, 0.035), 0);
  }
  b.Tail_01.position.y += 0.928 - b.Hips.position.y;
  tailNames.forEach((id, i) => {
    const lag = i * 0.44;
    b[id].rotation.set(
      0.032 * w * Math.sin(7 * t - lag),
      shake
        ? 0.21 * Math.sin(6 * Math.PI * u - lag)
        : 0.071 * w * Math.sin(4 * t - lag),
      shake
        ? -0.22 + 0.16 * Math.sin(6 * Math.PI * u - lag)
        : 0.05 * proud - 0.042 * sulk + 0.046 * wave * w,
    );
  });
  if (hug) {
    const state = Object.values(b).map((n) => [
      n,
      n.position.clone(),
      n.quaternion.clone(),
      n.scale.clone(),
    ]);
    curl(b);
    b.Head.rotation.x += 0.15;
    b.Tail_01.position.y += 0.19;
    for (const [s, d] of sides) b["UpperArm_" + s].rotation.z = -d * 0.29;
    for (const [n, p, q, k] of state) {
      const mix = 1 - ease(0.12, end);
      n.position.lerp(p, mix);
      n.quaternion.slerp(q, mix);
      n.scale.lerp(k, mix);
    }
  }
}
