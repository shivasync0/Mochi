import { lengths, encore } from "./encore.mjs";
import { bedtime } from "./rest.mjs";
import { walk as stridePose } from "./walk.mjs";
import * as T from "three";
import { sides, tailNames } from "./skin.mjs";

const tau = 2 * Math.PI;
const V = T.Vector3,
  Q = T.Quaternion;
const down = new V(0, -1, 0);
const smooth = (a, b, x) => T.MathUtils.smoothstep(x, a, b);
const pulse = (a, b, c, t) => smooth(a, b, t) * (1 - smooth(b, c, t));

// Solve in world space so shoulder counter-rotation and hip sway never move a planted paw.
function plant(b, s, target, pitch) {
  const thigh = b["UpperLeg_" + s],
    shin = b["LowerLeg_" + s],
    paw = b["Foot_" + s];
  const hip = thigh.getWorldPosition(new V());
  const axis = target.clone().sub(hip);
  const half = axis.length() / 2;
  if (half > 0.39001) throw Error(JSON.stringify({ half, hip, target }));
  axis.normalize();
  const forward = new V(0, 0, 1);
  const pole = forward.addScaledVector(axis, -axis.z).normalize();
  const knee = hip
    .clone()
    .lerp(target, 0.5)
    .addScaledVector(pole, Math.sqrt(Math.max(0, 0.39 ** 2 - half ** 2)));
  function world(bone, q) {
    bone.quaternion.copy(
      bone.parent.getWorldQuaternion(new Q()).invert().multiply(q),
    );
  }
  world(
    thigh,
    new Q().setFromUnitVectors(down, knee.clone().sub(hip).normalize()),
  );
  world(
    shin,
    new Q().setFromUnitVectors(down, target.clone().sub(knee).normalize()),
  );
  world(paw, new Q().setFromEuler(new T.Euler(pitch, 0, 0)));
}
export const duration = {
  idle: 6,
  walk: 1.2,
  sit: 2,
  sleep: 13.4,
  wake: 3.2,
  jump: 1.4,
  picked_up: 2.4,
  happy: 2,
  sad: 2.5,
  ...lengths,
};
function pose(b, name, t) {
  const u = t / duration[name],
    wave = tau * u;
  if (Object.hasOwn(lengths, name)) return encore(b, name, t, plant);
  if (name === "walk") return stridePose(b, u);
  const lift = name === "picked_up",
    jump = name === "jump";
  const sit = name === "sit" ? smooth(0.05, 1.16, t) : 0;

  const happy = name === "happy" ? Math.sin(Math.PI * u) ** 2 : 0;
  const sad = name === "sad" ? Math.sin(Math.PI * u) ** 2 : 0;
  const breath = Math.sin(wave * (name === "idle" ? 2 : 1));
  const glance =
    name === "idle" ? pulse(0.6, 1.3, 2.3, t) - pulse(3, 4.2, 5.4, t) : 0;
  const coil = jump
    ? pulse(0, 0.27, 0.46, t) + 0.86 * pulse(0.9, 1.04, 1.29, t)
    : 0;
  const air = jump ? T.MathUtils.clamp((t - 0.42) / 0.53, 0, 1) : 0;
  const height = 4 * air * (1 - air);
  const stretch = jump
    ? pulse(0.3, 0.43, 0.65, t) + 0.55 * pulse(0.76, 0.92, 1.035, t)
    : 0;
  const sway = 0.52 * Math.sin(wave);

  b.Root.position.y = lift ? 0.46 + 0.04 * breath : 0.48 * height;
  b.Hips.position.set(
    0.051 * sway,
    0.913 - 0.26 * sit - 0.18 * coil + 0.022 * stretch,
    -0.085 * sit,
  );
  b.Hips.rotation.set(0, 0, 0.035 * sway);
  b.Spine.rotation.set(0.08 * sit + 0.15 * coil, 0, -0.023 * sway);
  b.Chest.rotation.set(-0.06 * sit, 0, 0.056 * happy * Math.sin(3 * wave));
  b.Chest.scale.set(
    1 + 0.014 * breath + 0.08 * coil,
    1 + 0.031 * breath - 0.13 * coil + 0.082 * stretch,
    1 + 0.02 * breath,
  );
  b.Neck.rotation.x = 0.12 * sad;
  b.Head.rotation.set(
    -0.04 + 0.025 * breath + 0.12 * coil + 0.21 * sad - 0.11 * happy,
    0.29 * glance + 0.045 * sway,
    0.07 * Math.sin(wave) + 0.17 * sad,
  );
  b.Jaw.rotation.x = 0.025 + 0.14 * happy;
  for (const [s, d] of sides) {
    const blink =
      name === "idle"
        ? Math.max(pulse(1.5, 1.61, 1.75, t), pulse(4.48, 4.58, 4.71, t))
        : 0;
    const lids = Math.max(blink, 0.41 * sad, 0.3 * coil);
    b["Eyelid_" + s].scale.y = 1 - 0.955 * lids;
    b["Eye_" + s].position.x = 0.036 * glance;
    b["Eye_" + s].position.y = -0.048 * sad;
    const twitch =
      name === "idle"
        ? pulse(2.3 + d * 0.09, 2.42 + d * 0.09, 2.68 + d * 0.09, t)
        : 0;
    b["Ear_" + s].rotation.z =
      d *
      (-0.23 * twitch -
        0.4 * sad +
        0.12 * happy +
        0.058 * Math.sin(wave * 2 - 0.6));
    const upper = b["UpperArm_" + s],
      elbow = b["LowerArm_" + s],
      hand = b["Paw_" + s];
    upper.rotation.set(
      0.1 * breath + 0.52 * height + 0.19 * lift * Math.sin(wave * 2 + d * 0.4),
      0,
      d * (1.65 * happy + 0.55 * height + 0.22 * lift),
    );
    elbow.rotation.x =
      -0.26 * sit - 0.32 * coil + 0.23 * lift * Math.sin(2 * wave - 0.64);
    hand.rotation.z =
      d *
      (0.31 * happy * Math.sin(5 * wave) +
        0.19 * lift * Math.sin(2 * wave - 1.1));
    if (lift) {
      b["UpperLeg_" + s].rotation.x = 0.22 * Math.sin(wave * 2 + d * 0.7);
      b["LowerLeg_" + s].rotation.x =
        0.23 + 0.13 * Math.sin(wave * 2 + d * 0.7 - 0.58);
      b["Foot_" + s].rotation.x =
        0.35 + 0.12 * Math.sin(wave * 2 + d * 0.7 - 1);
    } else {
      plant(
        b,
        s,
        new V(
          d * (0.41 + 0.095 * sit),
          0.2 + b.Root.position.y + 0.105 * height + 0.145 * sit,
          0.035 + 0.465 * sit + 0.115 * height,
        ),
        -1.26 * sit,
      );
    }
  }
  // Let the tail rest on the ground rather than sink as the hips lower.
  b.Tail_01.position.y += Math.max(0, 0.928 - b.Hips.position.y);
  tailNames.forEach((joint, i) => {
    const delay = wave - i * 0.41;
    b[joint].rotation.set(
      0.023 * Math.sin(delay),
      0.058 * Math.sin(delay + 0.7),
      0.036 * Math.sin(delay) +
        0.024 * sit +
        (lift ? (i === 0 ? -0.48 : -0.31) + 0.06 * Math.sin(delay * 2) : 0) +
        0.08 * height,
    );
  });
}

export function animate(bones) {
  const rest = Object.values(bones).map((b) => [
    b,
    b.position.clone(),
    b.quaternion.clone(),
    b.scale.clone(),
  ]);
  const clips = Object.entries(duration).map(([name, seconds]) => {
    const count = Math.round(
        seconds *
          (name === "walk" ? 60 : Object.hasOwn(lengths, name) ? 20 : 30),
      ),
      times = [],
      channels = new Map();
    for (let i = 0; i <= count; i++) {
      const time = (i * seconds) / count;
      times.push(time);
      for (const [b, p, q, s] of rest) {
        b.position.copy(p);
        b.quaternion.copy(q);
        b.scale.copy(s);
      }
      if (name === "sleep" || name === "wake")
        bedtime(bones, time, name === "wake", rest);
      else pose(bones, name, time);
      for (const [b] of rest)
        for (const k of ["position", "quaternion", "scale"]) {
          const path = b.name + "." + k;
          if (!channels.has(path)) channels.set(path, []);
          channels.get(path).push(...b[k].toArray());
        }
    }
    const tracks = [];
    for (const [path, v] of channels) {
      const [id, k] = path.split(".");
      const ref = rest
        .find(([b]) => b.name === id)
        [{ position: 1, quaternion: 2, scale: 3 }[k]].toArray();
      if (v.every((n, i) => Math.abs(n - ref[i % ref.length]) < 1e-6)) continue;
      const Track =
        k === "quaternion" ? T.QuaternionKeyframeTrack : T.VectorKeyframeTrack;
      tracks.push(new Track(path, times, v).optimize());
    }
    if (name === "study") {
      tracks.push(
        new T.VectorKeyframeTrack(
          "ReadingFrames.scale",
          [0, 0.4, 0.84, 1.04, seconds],
          [0, 0, 1.04, 1, 1].flatMap((n) => [n, n, n]),
        ),
      );
      tracks.push(
        new T.VectorKeyframeTrack(
          "ReadingFrames.position",
          [0, 0.41, 0.89, 1.04, seconds],
          [
            0, -0.61, 1.22, 0, -0.61, 1.22, 0, -0.09, 1.11, 0, -0.118, 1.079, 0,
            -0.118, 1.079,
          ],
        ),
      );
    }
    if (name === "wobble") {
      for (const [side] of sides) {
        const size = [0, 0, 1.1, 1, 1, 0.72, 0, 0];
        tracks.push(
          new T.VectorKeyframeTrack(
            "Spiral_" + side + ".scale",
            [0, 0.1, 0.32, 0.46, 1.71, 1.96, 2.16, seconds],
            size.flatMap((n) => [n, n, n]),
          ),
        );
      }
    }
    return new T.AnimationClip(name, seconds, tracks);
  });
  for (const [b, p, q, s] of rest) {
    b.position.copy(p);
    b.quaternion.copy(q);
    b.scale.copy(s);
  }
  return clips;
}
