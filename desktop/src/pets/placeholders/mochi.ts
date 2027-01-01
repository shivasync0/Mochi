import * as T from "three";
import type { Companion } from "../../engine/renderer";
import { coat, addTailFur } from "./fur.ts";

const cream = 0xffe7bb,
  rust = 0xcd4919,
  cocoa = 0x401d1e,
  teal = 0x079d98,
  dark = 0x053e49;
type Point = [number, number, number];
function group(parent: T.Object3D, ...xyz: Point) {
  const g = new T.Group();
  parent.add(g);
  g.position.set(...xyz);
  return g;
}
function oval(
  parent: T.Object3D,
  color: number,
  at: Point,
  radii: Point,
  segments = 32,
) {
  const m = new T.Mesh(
    new T.SphereGeometry(1, segments, segments / 2),
    new T.MeshStandardMaterial({ color, roughness: 0.79 }),
  );
  m.position.set(...at);
  m.scale.set(...radii);
  parent.add(m);
  return m;
}
function cord(
  parent: T.Object3D,
  color: number,
  width: number,
  ...points: Point[]
) {
  const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
  const m = new T.Mesh(
    new T.TubeGeometry(path, 24, width, 8),
    new T.MeshStandardMaterial({ color }),
  );
  parent.add(m);
  return m;
}
function stripedTail(root: T.Group) {
  const tail = group(root, 0.32, 0.48, -0.33);
  const curve = new T.CatmullRomCurve3([
    new T.Vector3(0, 0, 0),
    new T.Vector3(0.72, -0.08, -0.05),
    new T.Vector3(1.15, 0.13, 0.03),
    new T.Vector3(1.37, 0.6, 0.11),
    new T.Vector3(1.34, 1.07, 0.15),
    new T.Vector3(1.1, 1.42, 0.18),
  ]);
  const geo = new T.TubeGeometry(curve, 128, 1, 36);
  const pos = geo.attributes.position;
  const col = [];
  for (let i = 0; i < pos.count; i++) {
    const u = geo.attributes.uv.getX(i);
    const radius =
      (0.31 + 0.115 * Math.sin(Math.PI * u)) *
      Math.sqrt(1 - T.MathUtils.clamp((u - 0.84) / 0.16, 0, 1) ** 2);
    const p = new T.Vector3()
      .fromBufferAttribute(pos, i)
      .lerp(curve.getPointAt(u), 1 - radius);
    pos.setXYZ(i, p.x, p.y, p.z);
    const c = new T.Color(
      u > 0.82 ? 0xffcb87 : Math.cos(7 * Math.PI * u) > 0 ? 0x902913 : 0xf2792a,
    );
    col.push(c.r, c.g, c.b);
  }
  geo.setAttribute("color", new T.Float32BufferAttribute(col, 3));
  geo.computeVertexNormals();
  tail.add(
    new T.Mesh(
      geo,
      new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 }),
    ),
  );
  addTailFur(tail, geo, curve);
  return tail;
}
function mask(x: number, y: number, z: number) {
  const a = Math.abs(x);
  const c = new T.Color(rust).lerp(
    new T.Color(0xff8226),
    Math.max(0, y) * 0.76,
  );
  if (z < 0.12) return c;
  const cheek = y < -0.47 + 0.53 * a;
  const brow =
    ((a - 0.47) / 0.197) ** 2 + ((y - 0.32 + 0.19 * (a - 0.47)) / 0.132) ** 2 <
    1;
  const stripe = a > 0.68 + 0.24 * y && a < 0.84 + 0.11 * y && y < 0.21;
  const muzzle = (x / 0.39) ** 2 + ((y + 0.4) / 0.34) ** 2 < 1;
  if (brow || stripe || muzzle || cheek) c.setHex(cream);
  if (
    ((a - 0.415 + 0.36 * (y + 0.14)) / 0.265) ** 2 + ((y + 0.15) / 0.334) ** 2 <
      1 ||
    (y < -0.21 && y > -0.67 && Math.abs(a - 0.39 + 0.51 * (y + 0.14)) < 0.087)
  )
    c.setHex(0x662317);
  return c;
}

export function createMochi(): Companion {
  const root = new T.Group();
  const tail = stripedTail(root);
  tail.name = "Tail";
  const torso = group(root, 0, 0.13, 0);
  oval(torso, cocoa, [0, 0.35, 0], [0.81, 0.41, 0.59]);
  oval(torso, teal, [0, 0.74, 0], [0.77, 0.78, 0.64]);
  oval(torso, 0x08787b, [0, 0.39, 0.01], [0.77, 0.21, 0.62]);
  oval(torso, dark, [0, 1.15, -0.09], [0.97, 0.4, 0.74]);
  oval(torso, 0x096866, [0, 1.08, -0.06], [0.94, 0.34, 0.76]);
  for (const s of [-1, 1]) {
    const collar = oval(
      torso,
      teal,
      [s * 0.396, 1.057, 0.451],
      [0.514, 0.154, 0.239],
    );
    collar.rotation.z = s * 0.258;
  }
  oval(torso, 0x117b79, [0, 0.57, 0.581], [0.396, 0.209, 0.095]);
  cord(
    torso,
    0x56c8b2,
    0.014,
    [-0.28, 0.68, 0.636],
    [0, 0.722, 0.659],
    [0.28, 0.68, 0.636],
  );
  const head = group(torso, 0, 1.96, 0.025);
  head.name = "Head";
  const face = oval(head, rust, [0, 0, 0], [1.18, 0.966, 0.872], 160);
  coat(face, mask, 23500, 0.048);
  const eyes: T.Group[] = [],
    ears: T.Group[] = [];
  for (const s of [-1, 1]) {
    const foot = group(root, s * 0.52, 0.303, 0.492);
    foot.rotation.z = -s * 0.39;
    oval(foot, cocoa, [0, 0, 0], [0.31, 0.346, 0.315]);
    oval(foot, 0x9e5760, [0, -0.054, 0.289], [0.135, 0.105, 0.034]);
    for (const i of [-1, 0, 1])
      oval(
        foot,
        0xe59b84,
        [i * 0.102, 0.105 - 0.022 * i * i, 0.282],
        [0.041, 0.052, 0.028],
      );
    const arm = group(torso, s * 0.584, 0.77, 0.395);
    arm.rotation.z = -s * 0.45;
    oval(arm, 0x098885, [0, 0, 0], [0.247, 0.374, 0.237]);
    oval(arm, 0x075961, [0, -0.19, 0.085], [0.228, 0.115, 0.207]);
    oval(arm, cocoa, [0, -0.3, 0.13], [0.185, 0.218, 0.198]);
    cord(
      torso,
      cream,
      0.021,
      [s * 0.2, 1.02, 0.625],
      [s * 0.18, 0.93, 0.717],
      [s * 0.223, 0.805, 0.7],
    );
    oval(torso, 0xffae39, [s * 0.223, 0.805, 0.7], [0.043, 0.065, 0.043]);
    const ear = group(head, s * 0.779, 0.698, -0.095);
    ears.push(ear);
    const shell = oval(ear, cream, [0, 0, 0], [0.379, 0.528, 0.239]);
    coat(
      shell,
      (_x, y, z) => new T.Color(z < -0.01 && y < 0.72 ? rust : cream),
      2400,
      0.074,
    );
    oval(ear, 0x572128, [0, 0.027, 0.107], [0.28, 0.401, 0.177]);
    oval(ear, 0xb85b52, [0, 0.012, 0.148], [0.19, 0.284, 0.156]);
    const eye = group(head, s * 0.478, -0.118, 0.799);
    eye.name = s < 0 ? "Eye_L" : "Eye_R";
    eyes.push(eye);
    eye.rotation.y = s * 0.3;
    oval(eye, 0x39191b, [0, 0, 0], [0.242, 0.269, 0.093]);
    const iris = oval(eye, 0x87401c, [0, -0.016, 0.026], [0.21, 0.233, 0.124]);
    iris.material.roughness = 0.27;
    const pupil = oval(
      eye,
      0x180e19,
      [-s * 0.012, 0.019, 0.065],
      [0.183, 0.198, 0.106],
    );
    pupil.material.roughness = 0.2;
    for (const [x, y, r] of [
      [-0.072, 0.105, 0.06],
      [0.083, 0.038, 0.024],
      [-0.023, -0.165, 0.015],
    ]) {
      const glint = oval(eye, 0xffffff, [x, y, 0.164], [r, r, 0.02], 16);
      glint.material.emissive.setHex(0xfff7ed);
    }
    oval(head, cream, [s * 0.123, -0.35, 0.822], [0.224, 0.172, 0.151]);
    cord(
      head,
      0x37161a,
      0.014,
      [0, -0.34, 0.981],
      [s * 0.034, -0.395, 0.978],
      [s * 0.105, -0.412, 0.971],
      [s * 0.153, -0.383, 0.974],
    );
  }
  const nose = oval(head, 0x2e1519, [0, -0.26, 0.976], [0.123, 0.084, 0.071]);
  nose.material.roughness = 0.31;
  oval(head, 0x995955, [-0.026, -0.226, 1.038], [0.042, 0.012, 0.009]);
  let blinkAt = 1.65;
  return {
    root,
    update(t) {
      const breath = Math.sin(t * 2.38);
      torso.scale.y = 1 + 0.014 * breath;
      head.rotation.set(
        0.024 * breath - 0.045,
        -0.1 + 0.097 * Math.sin(0.81 * t),
        0.057 * Math.sin(1.17 * t),
      );
      tail.rotation.z = 0.054 * Math.sin(t * 1.6);
      ears.forEach((ear, i) => {
        ear.rotation.z =
          (i ? -1 : 1) *
          (0.53 + 0.13 * Math.exp(-((((t + i * 0.14) % 6) - 3) ** 2) / 0.026));
      });
      if (t > blinkAt + 0.23) blinkAt = t + 2.1 + Math.random() * 3.8;
      const phase = T.MathUtils.clamp((t - blinkAt) / 0.23, 0, 1);
      for (const eye of eyes)
        eye.scale.y = 1 - 0.96 * Math.sin(Math.PI * phase) ** 2;
    },
  };
}
