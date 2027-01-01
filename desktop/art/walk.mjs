import * as T from "three";
import { pawPath } from "../generated/engine/gait.ts";
import { sides, tailNames } from "./skin.mjs";

const V = T.Vector3,
  Q = T.Quaternion;
export const turn = (Math.PI * 2) / 10;
const tau = 2 * Math.PI;
export const stride = 1;
// Solve each pair of links in the sagittal plane. Elbows fold backward,
// knees forward. The wrist orientation is independent of the upper limb.
function aim(bone, q) {
  bone.quaternion.copy(
    bone.parent.getWorldQuaternion(new Q()).invert().multiply(q),
  );
}
function reach(upper, lower, paw, target, pitch, fore) {
  const start = upper.getWorldPosition(new V());
  const axis = target.clone().sub(start);
  const distance = axis.length();
  const a = lower.position.length(),
    b = paw.position.length();
  if (distance > a + b + 1e-5 || distance < Math.abs(a - b))
    throw Error(
      upper.name +
        " out of reach " +
        distance +
        " " +
        JSON.stringify({ start, target }),
    );
  axis.normalize();
  const along = (distance * distance + a * a - b * b) / (2 * distance);
  const pole = new V(0, 0, 1).addScaledVector(axis, -axis.z).normalize();
  const joint = start
    .clone()
    .addScaledVector(axis, along)
    .addScaledVector(
      pole,
      (fore ? -1 : 1) * Math.sqrt(Math.max(0, a * a - along * along)),
    );
  aim(
    upper,
    new Q().setFromUnitVectors(
      lower.position.clone().normalize(),
      joint.clone().sub(start).normalize(),
    ),
  );
  aim(
    lower,
    new Q().setFromUnitVectors(
      paw.position.clone().normalize(),
      target.clone().sub(joint).normalize(),
    ),
  );
  aim(paw, new Q().setFromEuler(new T.Euler(pitch, 0, 0)));
}
export function walk(b, u, circle = false) {
  const cycle = tau * u;
  const sway = Math.sin(cycle - 0.24);
  const lift = Math.cos(2 * cycle - 0.62);
  b.Hips.position.set(-0.072 * sway, 0.892 - 0.027 * lift, -0.46);
  b.Hips.rotation.set(1.265, 0.127 * Math.cos(cycle), 0.063 * sway, "YXZ");
  b.Spine.position.y = 0.33;
  b.Spine.rotation.set(0.196 + 0.024 * lift, 0, 0.097 * Math.cos(cycle));
  b.Chest.position.y = 0.48;
  b.Chest.rotation.set(
    0.13 + 0.03 * Math.cos(2 * cycle - 1.2),
    0.046 * sway,
    0.12 * Math.cos(cycle - 0.3),
  );
  b.Neck.rotation.x = -1.06;
  aim(
    b.Head,
    new Q().setFromEuler(
      new T.Euler(
        0.056 + 0.051 * Math.cos(2 * cycle - 1.67),
        0.07 * Math.sin(cycle - 0.65) + (circle ? 0.29 : 0),
        0.043 * sway,
      ),
    ),
  );
  for (const [s, d] of sides) {
    b["Ear_" + s].rotation.z = d * 0.075 * Math.sin(2 * cycle - 0.9 + d * 0.16);
    const back = pawPath(u, d, false, stride, 0.162),
      front = pawPath(u, d, true, stride, 0.143);
    for (const fore of [false, true]) {
      const p = fore ? front : back;
      const target = new V(
        d * (fore ? 0.54 : 0.41),
        (fore ? 0.269 : 0.219) + p.y,
        (fore ? 0.5 : -0.46) + p.z,
      );
      // Circling changes the footprint into an arc about the bed's centre.
      if (circle) {
        target.z -= p.z;
        target.applyAxisAngle(new V(0, 1, 0), p.z * turn);
      }
      const upper = b[(fore ? "UpperArm_" : "UpperLeg_") + s];
      const lower = b[(fore ? "LowerArm_" : "LowerLeg_") + s];
      const paw = b[(fore ? "Paw_" : "Foot_") + s];
      // Shoulder blades glide over the rib cage as the front paw reaches.
      if (fore) {
        const shoulder = new V(
          d * 0.54 + 0.044 * sway + 0.28 * (target.x - d * 0.54),
          0.658 + 0.03 * lift + 0.023 * d * sway,
          0.45 + 0.35 * (target.z - 0.5),
        );
        upper.position.copy(b.Chest.worldToLocal(shoulder));
      }
      let pitch = p.pitch;
      if (!circle) {
        // Rock over the contact patch. The planted edge travels at ground
        // speed even while the ankle accelerates into toe-off.
        const heel = 1 - T.MathUtils.smoothstep(p.phase, 0, 0.098);
        const toe = T.MathUtils.smoothstep(p.phase, 0.48, 0.6);
        const relax = T.MathUtils.smoothstep(p.phase, 0.6, 0.79);
        const land = T.MathUtils.smoothstep(p.phase, 0.83, 1);
        pitch += 0.235 * toe * (1 - relax) - 0.12 * (heel + land);
        const edge = pitch > 0 ? 0.085 : -0.06;
        const h = fore ? 0.269 : 0.219;
        target.z += edge * (1 - Math.cos(pitch)) + h * Math.sin(pitch);
        target.y += h * (Math.cos(pitch) - 1) + edge * Math.sin(pitch);
      }
      reach(upper, lower, paw, target, pitch, fore);
      if (circle) paw.rotateY(p.z * turn);
    }
  }
  b.Tail_01.position.copy(
    b.Hips.worldToLocal(new V(0.04, 1.06 - 0.025 * lift, -0.84)),
  );
  aim(
    b.Tail_01,
    new Q().setFromEuler(
      new T.Euler(
        0,
        1.51 + 0.22 * Math.sin(cycle - 0.92),
        0.48 + 0.067 * Math.cos(2 * cycle - 1.8),
        "YXZ",
      ),
    ),
  );
  tailNames.slice(1).forEach((name, i) => {
    b[name].rotation.y = 0.051 * Math.sin(cycle - i * 0.49 - 1);
    b[name].rotation.z = 0.067 + 0.025 * Math.sin(2 * cycle - i * 0.54);
  });
}
