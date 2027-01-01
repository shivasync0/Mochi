import { group, oval, cord, rig, sides, smile, gem } from "./rig.ts";
export default function noodle() {
  const { body, head, eye, blush, idle } = rig(3.146);
  body.name = "noodle";
  const pink = 0xffa6b2,
    berry = 0xdf326a,
    cream = 0xffe2c0;
  head.position.y = 1.96;
  const gills: ReturnType<typeof group>[] = [];
  oval(head, pink, [0, 0, 0], [1.21, 0.94, 0.86], 64).material.roughness = 0.48;
  oval(body, pink, [0, 0.762, 0], [0.777, 0.79, 0.65]);
  oval(body, cream, [0, 0.659, 0.33], [0.542, 0.568, 0.402], 64);
  smile(head, 0.828, -0.25);
  for (const s of sides) {
    eye(s * 0.512, -0.02, 0.769, 0.212, 0x773966);
    blush(s, 0.64);
    for (let i = 0; i < 3; i++) {
      const fin = group(head, s * 0.91, 0.273 - i * 0.295, -0.13);
      gills.push(fin);
      fin.name = "Gill" + gills.length;
      const len = 0.93 - i * 0.147;
      oval(fin, berry, [0, len * 0.49, 0], [0.139, len * 0.56, 0.138]);
      for (let j = 1; j < 6; j++)
        for (const k of sides) {
          const branch = oval(
            fin,
            0xff6286,
            [k * 0.119, j * len * 0.147, 0],
            [0.068, 0.169, 0.084],
            20,
          );
          branch.rotation.z = -k * 0.67;
        }
      gem(fin, 0, len, 0, 0xff8d87);
    }
    const front = group(body, 0, 0, 0);
    front.name = s < 0 ? "Front_L" : "Front_R";
    const arm = oval(
      front,
      pink,
      [s * 0.537, 0.745, 0.472],
      [0.185, 0.419, 0.187],
    );
    arm.rotation.z = -s * 0.41;
    const foot = group(body, 0, 0, 0);
    foot.name = s < 0 ? "Step_L" : "Step_R";
    oval(foot, pink, [s * 0.489, 0.235, 0.438], [0.322, 0.243, 0.367]);
    for (let j = -1; j <= 1; j++)
      oval(
        foot,
        0xff859f,
        [s * 0.489 + 0.12 * j, 0.18, 0.765 - 0.022 * j * j],
        [0.073, 0.08, 0.08],
      );
  }
  // Tiny lily pad and flower
  const leaf = group(head, -0.325, 0.865, 0.08);
  leaf.rotation.z = 0.22;
  oval(leaf, 0x28ba90, [0, 0, 0], [0.432, 0.074, 0.343]);
  for (let j = 0; j < 5; j++) {
    const a = j * Math.PI * 0.4;
    oval(
      leaf,
      0xfff4cf,
      [0.142 * Math.sin(a), 0.067, 0.142 * Math.cos(a)],
      [0.108, 0.095, 0.11],
    );
  }
  gem(leaf, 0, 0.147, 0, 0xffac21);
  cord(
    body,
    0xfe8199,
    0.019,
    [-0.11, 0.73, 0.739],
    [0, 0.67, 0.751],
    [0.11, 0.73, 0.739],
  );
  return idle(2.16, (t, w) => {
    gills.forEach(
      (f, i) =>
        (f.rotation.z =
          -sides[Math.floor(i / 3)] *
          (0.65 + 0.52 * (i % 3) + 0.095 * Math.sin(t * 3 + i))),
    );
    head.position.y = 1.96 + 0.042 * w;
    leaf.rotation.z = 0.22 + 0.08 * w;
  });
}
