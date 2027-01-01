import { T, group, oval, cord, rig, sides, gem } from "./rig.ts";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
export default function byte() {
  const { head, body, idle } = rig(3.299);
  body.name = "byte";
  const white = 0xe0f3fa,
    blue = 0x3256b9,
    ink = 0x132446,
    gold = 0xff9522;
  function shell(
    parent: T.Group,
    w: number,
    h: number,
    d: number,
    r: number,
    c: number,
    y: number,
    z: number,
  ) {
    const part = new T.Mesh(
      new RoundedBoxGeometry(w, h, d, 5, r),
      new T.MeshStandardMaterial({
        color: c,
        roughness: 0.29,
        metalness: 0.16,
      }),
    );
    parent.add(part);
    part.position.set(0, y, z);
    return part;
  }
  head.position.y = 2.015;
  shell(head, 2.35, 1.68, 1.48, 0.55, white, 0, 0);
  shell(head, 2.13, 1.4, 0.69, 0.34, blue, 0, 0.476);
  shell(head, 2.02, 1.29, 0.62, 0.31, ink, 0, 0.555);
  const tip = group(head, 0, 0.71, 0);
  cord(tip, ink, 0.052, [0, 0, 0], [0.08, 0.31, 0], [0.23, 0.434, 0]);
  tip.name = "Antenna";
  const light = gem(tip, 0.23, 0.434, 0, gold);
  light.scale.setScalar(0.142);
  oval(body, ink, [0, 1.12, 0], [0.44, 0.26, 0.39]);
  shell(body, 1.25, 1.02, 1, 0.35, white, 0.72, 0);
  shell(body, 0.69, 0.34, 0.12, 0.06, ink, 0.75, 0.491);
  for (let i = -1; i <= 1; i++)
    shell(body, 0.117, 0.18, 0.05, 0.023, 0x27fbe4, 0.75, 0.56).position.x =
      i * 0.18;
  cord(
    head,
    0x52eeff,
    0.018,
    [-0.14, -0.18, 0.886],
    [0, -0.25, 0.892],
    [0.14, -0.18, 0.886],
  );
  const arms: T.Group[] = [],
    eyes: T.Mesh[] = [];
  for (const s of sides) {
    const ear = oval(head, blue, [s * 1.148, 0, 0], [0.206, 0.44, 0.39]);
    ear.material.roughness = 0.32;
    oval(head, gold, [s * 1.276, 0, 0], [0.111, 0.29, 0.29]);
    const led = oval(
      head,
      0x4fffff,
      [s * 0.43, 0.06, 0.882],
      [0.109, 0.237, 0.045],
    );
    led.material.emissive.setHex(0x16e9ff);
    led.name = "Pupil" + eyes.length;
    eyes.push(led);
    for (let j = 0; j < 3; j++)
      oval(
        head,
        0xff7992,
        [s * (0.58 + j * 0.076), -0.195, 0.879],
        [0.017, 0.05, 0.015],
        16,
      ).rotation.z = -0.29;
    const arm = group(body, s * 0.65, 0.945, 0);
    arms.push(arm);
    arm.name = s < 0 ? "Arm_L" : "Arm_R";
    oval(arm, ink, [0, 0, 0], [0.216, 0.19, 0.2]);
    oval(arm, blue, [0, -0.29, 0.11], [0.21, 0.31, 0.262]);
    oval(arm, white, [0, -0.4, 0.13], [0.22, 0.235, 0.268]);
    const foot = group(body, 0, 0, 0);
    foot.name = s < 0 ? "Step_L" : "Step_R";
    const boot = group(foot, s * 0.376, 0.247, 0.235);
    shell(boot, 0.61, 0.42, 0.81, 0.19, blue, 0, 0);
    shell(boot, 0.59, 0.137, 0.77, 0.066, ink, -0.174, 0);
    shell(boot, 0.27, 0.06, 0.04, 0.019, gold, 0, 0.402);
  }
  return idle(2.8, (t, w, b) => {
    eyes.forEach((e) => (e.scale.y = 0.237 * b));
    arms.forEach((a, i) => (a.rotation.z = sides[i] * (0.41 + 0.17 * w)));
    head.position.y = 2.015 + 0.055 * w;
    tip.rotation.z = 0.23 * Math.sin(t * 3);
    light.material.emissiveIntensity = 1.3 + w;
  });
}
