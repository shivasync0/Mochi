import * as T from "three";
import { sides, tailNames } from "./skin.mjs";
import { walk, turn } from "./walk.mjs";

const smooth = (x, a, b) => T.MathUtils.smoothstep(x, a, b);
const pulse = (x, a, b, c) => smooth(x, a, b) * (1 - smooth(x, b, c));

// Give each segment a world orientation along a flat curl around the forepaws.
export function curl(b) {
  b.Hips.position.set(-0.17, 0.635, -0.25);
  b.Spine.rotation.x = 0.5;
  b.Chest.rotation.x = 0.36;
  b.Chest.scale.y = 0.81;
  b.Neck.rotation.x = -0.68;
  b.Neck.position.y = 0.11;
  b.Head.position.y = 0.38;
  b.Head.rotation.set(0.03, 0.33, 0.29);
  for (const [s, d] of sides) {
    b["Eyelid_" + s].scale.y = 0.046;
    b["Ear_" + s].rotation.z = -0.26 * d;
    b["UpperArm_" + s].rotation.set(-0.49, 0, 0.14 * d);
    b["LowerArm_" + s].rotation.x = -0.52;
    b["UpperLeg_" + s].rotation.x = -1.32;
    b["LowerLeg_" + s].rotation.x = 1.02;
    b["Foot_" + s].rotation.x = -0.68;
  }
  b.Tail_01.position.set(0.42, -0.18, -0.07);
  const angles = [0.36, 1.06, 1.71, 2.27, 2.86, 3.08, 3.39];
  for (let i = 0; i < angles.length; i++) {
    const bone = b[tailNames[i]];
    const v = b[tailNames[Math.min(6, i + 1)]].position;
    const yaw = new T.Quaternion().setFromAxisAngle(
      new T.Vector3(0, 1, 0),
      -angles[i],
    );
    const align = new T.Quaternion().setFromUnitVectors(
      v.clone().normalize(),
      new T.Vector3(1, 0, 0),
    );
    bone.quaternion.copy(
      bone.parent
        .getWorldQuaternion(new T.Quaternion())
        .invert()
        .multiply(yaw)
        .multiply(align),
    );
  }
}
function stretch(b, yawn, reach, eyes) {
  b.Hips.position.y = 0.91 - 0.072 * yawn;
  b.Head.rotation.x = -0.37 * yawn - 0.15 * reach;
  b.Spine.rotation.x = -0.11 * reach;
  b.Jaw.scale.y = 1 + 2.15 * yawn;
  b.Jaw.position.y += 0.041 * yawn;
  b.Jaw.rotation.x = 0.04 * yawn;
  for (const [s, d] of sides) {
    b["Eyelid_" + s].scale.y = 1 - 0.956 * eyes;
    b["UpperArm_" + s].rotation.set(
      -0.75 * reach,
      0,
      d * (0.5 * yawn + 1.6 * reach),
    );
    b["LowerArm_" + s].rotation.x = -0.34 * reach;
    b["Ear_" + s].rotation.z = -0.17 * d * eyes;
  }
}

// Sample and blend independently from bind pose so a later sample never
// inherits a joint transform from a previous phase.
export function bedtime(b, t, waking, rest) {
  function blend(fn, amount) {
    const before = rest.map(([n]) => [
      n.position.clone(),
      n.quaternion.clone(),
      n.scale.clone(),
    ]);
    for (const [n, p, q, s] of rest) {
      n.position.copy(p);
      n.quaternion.copy(q);
      n.scale.copy(s);
    }
    fn();
    rest.forEach(([n], i) => {
      const k = typeof amount === "function" ? amount(n.name) : amount;
      n.position.lerp(before[i][0], 1 - k);
      n.quaternion.slerp(before[i][1], 1 - k);
      n.scale.lerp(before[i][2], 1 - k);
    });
  }
  if (waking) {
    curl(b);
    const eyes = Math.max(
      1 - smooth(t, 0.36, 1.35),
      pulse(t, 1.45, 1.57, 1.8),
      pulse(t, 2.05, 2.17, 2.39),
    );
    blend(
      () => stretch(b, 0, pulse(t, 0.98, 1.94, 3.15), eyes),
      smooth(t, 0, 1.57),
    );
    return;
  }
  const yawn = pulse(t, 0.06, 0.89, 1.74);
  stretch(b, yawn, pulse(t, 0.78, 1.63, 2.47), yawn);
  if (t <= 2) return;
  const f = T.MathUtils.clamp((t - 2.8) / 8, 0, 1);
  // Integrate a short acceleration and braking ramp, exactly ten cycles.
  const cycles =
    (10 * (f < 0.1 ? 5 * f * f : f > 0.9 ? 0.9 - 5 * (1 - f) ** 2 : f - 0.05)) /
    0.9;
  blend(() => walk(b, cycles, true), smooth(t, 2, 2.8));
  b.Root.rotation.y = turn * cycles;
  if (t > 10.8)
    blend(
      () => curl(b),
      (n) =>
        n.startsWith("Tail") ? smooth(t, 11.35, 13.4) : smooth(t, 10.8, 12.58),
    );
}
