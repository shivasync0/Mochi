import * as T from "three";
import { pawPath } from "./gait.ts";

// Procedural pets keep their resting proportions. Offsets below move each
// foot in ground space, independent of the breathing and sway of its parent.
export function steps(body: T.Object3D, head: T.Object3D) {
  const parts = (label: string) =>
    ["L", "R"].map((s) => body.getObjectByName(label + "_" + s));
  const feet = [...parts("Step"), ...parts("Front")];
  const arms = parts("Arm"),
    wings = parts("Wing"),
    ears = parts("Ear");
  const fox = body.name === "ziggy",
    newt = body.name === "noodle",
    robot = body.name === "byte",
    owl = body.name === "pip";
  const four = !!feet[2];
  const tail = body.getObjectByName("Tail"),
    tip = body.getObjectByName("Antenna");
  const gills = Array.from({ length: 6 }, (_, i) =>
    body.getObjectByName("Gill" + (i + 1)),
  );
  const inverse = new T.Matrix4(),
    offset = new T.Matrix4(),
    rest = new T.Matrix4();
  let u = 0,
    weight = 0;
  return (
    walking: boolean,
    phase: number,
    blend: number,
    dt: number,
    sleep: number,
    picked: number,
    joy: number,
    orient = 0,
  ) => {
    if (!feet[0]) return;
    if (walking) u = phase;
    weight = walking ? blend : Math.max(0, weight - dt * 4);
    const cycle = 2 * Math.PI * u;
    const sway = Math.sin(cycle - 0.14) * weight;
    const reach = Math.cos(cycle) * weight;
    const bob = Math.sin(cycle) ** 2 * weight;
    body.position.x = -sway * (owl ? 0.12 : robot ? 0.056 : 0.079);
    const yaw = (four ? 0.112 : -0.095) * reach;
    body.rotation.y = yaw + orient * (1 - weight);
    body.rotation.x = weight * (four ? 0.91 : 0.036);
    body.position.z = four ? -0.69 * weight : 0;
    body.position.y += four ? 0.35 * weight : 0;
    head.rotation.x +=
      -body.rotation.x + 0.047 * Math.cos(2 * cycle - 0.83) * weight;
    head.rotation.y -= yaw * 0.8;
    head.rotation.z -= sway * 0.047;
    if (fox || newt) {
      head.position.z = -0.17 * weight;
      if (fox) head.position.y = 1.71 + 0.06 * bob;
      else head.position.y -= 0.1 * weight;
    }
    if (tail) {
      tail.position.set(
        0.56 - 0.51 * weight,
        0.41 - 0.18 * weight,
        -0.395 - 0.096 * weight,
      );
      tail.rotation.set(
        -body.rotation.x,
        weight * (1.42 + 0.26 * Math.sin(cycle - 0.85)) - 1.25 * sleep,
        tail.rotation.z + 0.21 * weight,
      );
    }
    if (tip) tip.rotation.x = 0.25 * Math.sin(cycle * 2 - 0.7) * weight;
    ears.forEach((ear, i) => {
      if (ear)
        ear.rotation.x =
          weight * (0.13 + 0.121 * Math.sin(cycle * 2 - 0.74 - i * 0.32));
    });
    gills.forEach((g, i) => {
      if (g)
        g.rotation.x = -weight * (0.18 + 0.18 * Math.sin(2 * cycle - i * 0.43));
    });
    arms.forEach((arm, i) => {
      if (arm)
        arm.rotation.x =
          (i ? 1 : -1) * (-0.64 * reach + 0.18 * picked + 0.8 * joy);
    });
    wings.forEach((wing, i) => {
      if (!wing) return;
      const side = i ? 1 : -1;
      wing.rotation.x = side * 0.32 * reach;
      wing.rotation.z += side * (0.38 * bob + joy * 0.45 + 0.22 * picked);
      wing.rotation.y = side * (0.3 * weight + 0.21 * sway);
    });
    body.updateMatrix();
    inverse.copy(body.matrix).invert();
    feet.forEach((foot, i) => {
      if (!foot) return;
      const fore = i > 1,
        side = i % 2 ? 1 : -1;
      const contact = pawPath(
        u,
        side,
        fore,
        four ? 1 : 0.6,
        owl ? 0.19 : robot ? 0.147 : 0.155,
        four ? 0.6 : 0.5,
      );
      const z =
        contact.z +
        (fore ? (newt ? 0.029 : 0) : four ? (fox ? -0.53 : -0.85) : 0);
      const y = contact.y - (fore && newt ? 0.35 : 0);
      // Swing from the pad instead of rotating around the torso origin.
      const pitch = 0.54 * contact.pitch;
      const center = fore ? 0.48 : fox ? 0.127 : robot ? 0.235 : 0.43;
      offset.makeRotationX(pitch);
      offset.setPosition(
        0,
        y + center * Math.sin(pitch),
        z + center * (1 - Math.cos(pitch)),
      );
      foot.matrixAutoUpdate = false;
      foot.matrix.multiplyMatrices(inverse, offset);
      const values = foot.matrix.elements;
      for (let k = 0; k < 16; k++)
        values[k] = T.MathUtils.lerp(rest.elements[k], values[k], weight);
      foot.matrixWorldNeedsUpdate = true;
    });
  };
}
