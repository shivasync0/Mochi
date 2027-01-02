import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import {
  ease,
  pulse,
  penPhase,
  ink,
  gust,
  dip,
  invert,
  slip,
} from "./beats.ts";

const pi = Math.PI;
type Parent = T.Object3D;
function group(parent: Parent, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  parent.add(g);
  g.position.set(x, y, z);
  return g;
}
function mesh(
  p: Parent,
  geo: T.BufferGeometry,
  color: number,
  x = 0,
  y = 0,
  z = 0,
) {
  const material = new T.MeshStandardMaterial({
    color,
    roughness: 0.55,
    side: T.DoubleSide,
  });
  const m = new T.Mesh(geo, material);
  p.add(m);
  m.position.set(x, y, z);
  return m;
}
function oval(
  p: Parent,
  c: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) {
  const m = mesh(p, new T.SphereGeometry(1, 28, 16), c, x, y, z);
  m.scale.set(w, h, d);
  return m;
}
function box(
  p: Parent,
  c: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  r = 0.022,
) {
  return mesh(p, new RoundedBoxGeometry(w, h, d, 3, r), c, x, y, z);
}
function line(p: Parent, c: number, points: number[][], r = 0.007) {
  const path = new T.CatmullRomCurve3(
    points.map(([x, y, z]) => new T.Vector3(x, y, z)),
  );
  return mesh(p, new T.TubeGeometry(path, 24, r, 6, false), c);
}

function fort(root: Parent) {
  const pillows = [
    0x2da995, 0xf99175, 0xefa935, 0x9671ce, 0xe9b568, 0x48b9a5, 0x53abdb,
  ].map((color, i) => {
    const p = group(root);
    const w = i === 6 ? 1.5 : 0.54;
    const cloth = box(p, color, 0, 0, 0, w, 0.33, 0.29, 0.133);
    cloth.material.roughness = 0.96;
    // A pinched waist, piping and two button tufts on each cushion.
    const attr = cloth.geometry.getAttribute("position");
    for (let v = 0; v < attr.count; v++) {
      const x = attr.getX(v),
        y = attr.getY(v);
      attr.setY(v, y * (1 + 0.19 * Math.pow((x / w) * 2, 4)));
    }
    cloth.geometry.computeVertexNormals();
    for (const sign of [-1, 1]) {
      const x = sign * w * 0.33;
      oval(p, 0xffedcd, x, 0, 0.143, 0.022, 0.022, 0.012);
      line(
        p,
        0xffdc9e,
        [
          [-w * 0.38, 0.113 * sign, 0.109],
          [0, 0.105 * sign, 0.139],
          [w * 0.38, 0.113 * sign, 0.109],
        ],
        0.005,
      );
    }
    return p;
  });
  return (t: number) => {
    pillows.forEach((p, i) => {
      const side = i % 2 ? 1 : -1,
        level = Math.floor(i / 2);
      const land = ease(t, 0.12 + 0.45 * i, 0.74 + 0.45 * i);
      const collapse = ease(t, 3.82 + (6 - i) * 0.059, 4.6 + (6 - i) * 0.059);
      const rise = 1 - ease(t, 5.92 + 0.1 * i, 6.65 + 0.1 * i);
      const wobble = Math.sin(t * 11 + i * 0.3) * pulse(t, 2.05, 3.82, 4.44);
      p.visible = land > 0 && rise > 0;
      p.scale.setScalar(Math.max(0.001, land * rise));
      p.position.set(
        side *
          ((i === 6 ? 0 : 0.6) * land * (1 - collapse) + 0.086 * collapse * i) +
          0.047 * wobble,
        0.17 +
          0.351 * level * land * (1 - collapse) +
          0.37 * Math.sin(pi * land) +
          0.035 * collapse * i +
          0.18 * Math.abs(Math.sin(pi * collapse * 2)) * (1 - collapse),
        0.1 * i,
      );
      p.rotation.z =
        side * (0.55 * (1 - land) + 0.018 * level + 0.33 * collapse) +
        0.16 * wobble;
    });
  };
}
function leaf(root: Parent) {
  const g = group(root);
  const a = oval(g, 0x78b540, 0, 0, 0, 0.49, 0.16, 0.19);
  a.rotation.x = 0.26;
  line(
    g,
    0xe5ec84,
    [
      [-0.49, 0, 0],
      [0, 0.018, 0.199],
      [0.48, 0, 0.03],
    ],
    0.012,
  );
  for (const d of [-1, 1])
    for (const i of [-1, 0, 1])
      line(
        g,
        0xbdde6b,
        [
          [i * 0.18, 0.015, 0.196],
          [i * 0.18 + 0.07, d * 0.079, 0.167],
          [i * 0.18 + 0.11, d * 0.105, 0.11],
        ],
        0.008,
      );
  return g;
}
function flight(root: Parent) {
  const balloon = group(root);
  const shell = oval(balloon, 0xf14b62, 0, 0.38, 0, 0.25, 0.321, 0.258);
  shell.material.roughness = 0.21;
  oval(balloon, 0xffefcb, -0.104, 0.515, 0.192, 0.038, 0.065, 0.02).rotation.z =
    -0.31;
  mesh(balloon, new T.ConeGeometry(0.037, 0.072, 14), 0xef3b55, 0, 0.05);
  line(
    balloon,
    0x794327,
    [
      [0, 0.04, 0],
      [-0.06, -0.2, 0],
      [-0.21, -0.7, 0],
    ],
    0.008,
  );
  const canopy = leaf(root);
  for (const d of [-1, 1])
    line(
      canopy,
      0x99532e,
      [
        [d * 0.39, -0.064, 0],
        [d * 0.29, -0.27, 0],
        [d * 0.18, -0.72, 0],
      ],
      0.006,
    );
  const confetti = Array.from({ length: 10 }, (_, i) =>
    box(root, i % 2 ? 0xffc447 : 0xff697e, 0, 0, 0, 0.047, 0.085, 0.015),
  );
  return (t: number) => {
    balloon.position.set(0.35 + 0.07 * Math.sin(3 * t), 1.14, 0.04);
    balloon.rotation.z = 0.12 * Math.cos(3 * t);
    balloon.scale.setScalar(
      0.001 + ease(t, 0, 0.63) * (1 - ease(t, 3.19, 3.29)),
    );
    const unfold = ease(t, 3.43, 3.96),
      land = ease(t, 6.84, 7.79);
    canopy.scale.setScalar(0.001 + unfold * (1 - land));
    canopy.position.set(
      0.086 * Math.sin(t * 2.4) - 0.5 * land,
      1.16 + 0.45 * (1 - unfold) - 0.99 * land,
      0.2,
    );
    canopy.rotation.z = 0.1 * Math.sin(3 * t) + land * 1.6;
    confetti.forEach((m, i) => {
      const a = i * 0.6283,
        f = ease(t, 3.19, 4.16);
      m.visible = f > 0 && f < 1;
      m.scale.setScalar(1 - f);
      m.rotation.z = 12 * f + i;
      m.position.set(
        0.34 + 0.55 * f * Math.sin(a),
        1.48 + 0.5 * f * Math.cos(a) - 0.63 * f * f,
        0.26,
      );
    });
  };
}
function stall(root: Parent) {
  const awning = group(root);
  for (const d of [-1, 1])
    box(awning, 0x955531, d * 0.57, 0.62, 0, 0.047, 1.16, 0.056);
  for (let i = -4; i <= 4; i++) {
    const c = i % 2 === 0 ? 0xe86745 : 0xffe1a8;
    box(awning, c, i * 0.153, 1.18, 0.08, 0.157, 0.156, 0.27, 0.016);
    oval(awning, c, i * 0.153, 1.108, 0.16, 0.078, 0.078, 0.056);
  }
  const table = group(root);
  box(table, 0x9f5431, 0, 0.13, 0, 1.18, 0.25, 0.2);
  box(table, 0xf2ac61, 0, 0.27, 0.08, 1.31, 0.066, 0.32);
  box(table, 0x10695f, 0, 0.148, 0.12, 0.58, 0.178, 0.054);
  const label = document.createElement("canvas");
  label.width = 320;
  label.height = 98;
  const ctx = label.getContext("2d")!;
  ctx.font = "900 72px sans-serif";
  ctx.fillStyle = "#fff5ce";
  ctx.textAlign = "center";
  ctx.fillText("CHAI", 160, 75);
  const map = new T.CanvasTexture(label);
  map.colorSpace = T.SRGBColorSpace;
  const sign = new T.Mesh(
    new T.PlaneGeometry(0.5, 0.155),
    new T.MeshBasicMaterial({ map, transparent: true }),
  );
  sign.position.set(0, 0.15, 0.157);
  table.add(sign);
  const pot = group(root);
  oval(pot, 0x248b8b, 0, 0, 0, 0.156, 0.144, 0.14);
  oval(pot, 0xf0a354, 0, 0.129, 0, 0.104, 0.038, 0.095);
  line(
    pot,
    0xfcb34a,
    [
      [0.09, 0.0, 0],
      [0.175, 0.019, 0],
      [0.206, 0.106, 0],
    ],
    0.03,
  );
  mesh(
    pot,
    new T.TorusGeometry(0.084, 0.021, 8, 22),
    0x2c635b,
    -0.153,
    0.04,
    0,
  );
  const cup = group(root);
  mesh(cup, new T.CylinderGeometry(0.092, 0.066, 0.138, 26), 0xffd59c);
  oval(cup, 0x994826, 0, 0.069, 0, 0.086, 0.012, 0.084);
  mesh(
    cup,
    new T.TorusGeometry(0.046, 0.014, 8, 20),
    0xffd59c,
    0.092,
    0.008,
    0,
  );
  const tea = box(root, 0xbf6624, 0.147, 0.534, 0.1, 0.017, 0.27, 0.018);
  const steam = [0, 1, 2].map(() =>
    oval(cup, 0xfff0d1, 0, 0, 0, 0.03, 0.054, 0.022),
  );
  return (t: number) => {
    const build = ease(t, 0.05, 0.78),
      end = ease(t, 6.65, 7.46),
      pour = pulse(t, 1.14, 2.33, 3.23);
    root.scale.setScalar(0.001 + build * (1 - end));
    awning.position.y = 0.26 * (1 - build);
    pot.position.set(0.4 - 0.055 * pour, 0.46 + 0.335 * pour, 0.08);
    pot.scale.x = -1;
    pot.rotation.z = 1.03 * pour;
    tea.visible = pour > 0.86;
    const serve = ease(t, 3.35, 4.23),
      taken = ease(t, 4.39, 5.11),
      back = ease(t, 5.41, 6.15);
    cup.position.set(
      0.146 + 0.33 * serve + 0.37 * (taken - back),
      0.38 +
        0.14 * Math.sin(pi * serve) +
        0.31 * (taken - back) +
        0.09 * pulse(t, 6.02, 6.17, 6.36),
      0.16,
    );
    cup.rotation.z = 0.91 * pulse(t, 4.55, 5.24, 5.86);
    steam.forEach((m, i) => {
      const p = (t + i / 3) % 1;
      m.visible = t > 2 && t < 5.3;
      m.position.set(0.043 * Math.sin(i + p * 5), 0.09 + 0.22 * p, 0);
      m.scale.set(0.02 * (1 - p), 0.042 * (1 - p), 0.018);
    });
  };
}
function toy(root: Parent, ball: boolean) {
  const toy = ball ? group(root) : leaf(root);
  if (ball) {
    oval(toy, 0xf56d37, 0, 0, 0, 0.097, 0.097, 0.097);
    mesh(toy, new T.TorusGeometry(0.094, 0.012, 8, 24), 0xffec9c).rotation.x =
      1.52;
  }
  return (t: number) => {
    const end = ball ? 5.6 : 4.6;
    toy.scale.setScalar(
      (ball ? 1 : 0.39) *
        pulse(t, 0, 0.28, end + 0.04) ** 0.32 *
        (1 - ease(t, end - 0.6, end)),
    );
    if (ball) {
      const f = (t * 2) % 1;
      toy.position.set(
        0.31 * Math.cos(t * 2 * pi),
        0.48 + 2.65 * f * (1 - f),
        0,
      );
    } else
      toy.position.set(
        0.48 * Math.sin(t * 3) * (1 - ease(t, 2.45, 3.33)),
        1.52 - 0.96 * ease(t, 0.2, 3.39),
        0,
      );
    toy.rotation.z = ball ? t * 6 : Math.sin(t * 5);
  };
}

function facet(parent: Parent, color: number, points: number[][]) {
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(points.flat(), 3));
  g.computeVertexNormals();
  return mesh(parent, g, color);
}

function doodle(root: Parent) {
  const heart = group(root, 0.54, 0.55),
    pencil = group(root);
  const stroke = line(
    heart,
    0xec4762,
    Array.from({ length: 55 }, (_, i) => {
      const p = ink(i / 54);
      return [p.x - 0.54, p.y - 0.55, 0];
    }),
    0.019,
  );
  stroke.material.emissive.setHex(0x882039);
  stroke.material.transparent = true;
  const eyes = [-1, 1].map((d) =>
    oval(heart, 0x662438, d * 0.064, 0.011, 0, 0.015, 0.026, 0.017),
  );
  const smile = line(
    heart,
    0x662438,
    [
      [-0.038, -0.01, 0],
      [0, -0.04, 0],
      [0.038, -0.01, 0],
    ],
    0.009,
  );
  const barrel = mesh(
    pencil,
    new T.CylinderGeometry(0.032, 0.032, 0.31, 6),
    0xffb333,
    -0.208,
    0,
  );
  barrel.rotation.z = pi / 2;
  mesh(pencil, new T.ConeGeometry(0.033, 0.08, 6), 0xffd29c, -0.04).rotation.z =
    -pi / 2;
  oval(pencil, 0x592b29, -0.005, 0, 0, 0.013, 0.013, 0.013);
  box(pencil, 0xf57974, -0.385, 0, 0, 0.068, 0.061, 0.061);
  box(pencil, 0x73c9bf, -0.351, 0, 0, 0.04, 0.067, 0.067);
  return (t: number) => {
    const u = penPhase(t),
      p = ink(u),
      vanish = ease(t, 5.62, 6.68);
    pencil.position.set(p.x, p.y, 0.14);
    // Project the barrel back from the tip towards the moving drawing paw.
    const dx = p.x - (0.15 + 0.11 * (p.x - 0.54)),
      dy = p.y - (0.354 + 0.28 * (p.y - 0.55));
    pencil.rotation.z = Math.atan2(dy, dx) + 0.26 * pulse(t, 4, 4.36, 4.92);
    const grip = ease(t, 0.06, 0.66) * (1 - ease(t, 4.07, 4.73));
    pencil.scale.set((grip * Math.hypot(dx, dy)) / 0.35, grip, grip);
    stroke.geometry.setDrawRange(0, Math.ceil(24 * u) * 36);
    stroke.material.opacity = 1 - vanish;
    const wink = ease(t, 3.94, 4.18) * (1 - ease(t, 5.36, 5.87));
    for (const child of [...eyes, smile]) child.visible = wink > 0.25;
    eyes[1].scale.y = 0.026 - 0.022 * pulse(t, 4.45, 4.63, 4.84);
    heart.rotation.z = 0.23 * wink * Math.sin(11 * t);
    heart.position.y = 0.55 + 0.12 * wink + 0.24 * vanish;
    heart.scale.setScalar(1 + 0.16 * wink - 0.48 * vanish);
  };
}

function rain(root: Parent) {
  const cloud = group(root),
    umbrella = group(root),
    fabric = group(umbrella, 0, 0.62);
  for (const [x, y, r] of [
    [-0.32, 0, 0.14],
    [-0.17, 0.074, 0.18],
    [0.016, 0.083, 0.214],
    [0.212, 0.051, 0.166],
    [0.34, -0.004, 0.104],
  ]) {
    oval(cloud, 0x9db9dd, x, y, 0, r, r * 0.89, 0.155);
  }
  oval(cloud, 0xaec6e4, 0, -0.039, 0.028, 0.392, 0.109, 0.133);
  const drops = Array.from({ length: 16 }, (_, i) =>
    oval(root, i % 2 ? 0x46a8ea : 0x75d8f1, 0, 0, 0, 0.013, 0.052, 0.014),
  );
  line(
    umbrella,
    0x664236,
    [
      [0, 0.72, 0],
      [0, 0.1, 0],
      [0, -0.03, 0],
      [-0.055, -0.061, 0],
      [-0.091, -0.011, 0],
    ],
    0.014,
  );
  const arc = (k: number) => [
    0.55 * Math.cos((k * pi) / 10),
    0,
    0.36 * Math.sin((k * pi) / 10),
  ];
  for (let i = 0; i < 20; i++) {
    const c = i % 4 < 2 ? 0xffbc2c : 0xf56c3c;
    facet(fabric, c, [arc(i), [0, 0.207, 0], arc(i + 1)]);
    if (i % 2 === 0) line(fabric, 0xffe09a, [arc(i), [0, 0.21, 0]], 0.005);
    const [x, , z] = arc(i + 0.5);
    oval(fabric, c, x, 0, z, 0.091, 0.048, 0.049);
  }
  oval(fabric, 0x8c4933, 0, 0.232, 0, 0.023, 0.046, 0.022);
  return (t: number) => {
    const pop = ease(t, 0.97, 1.66) * (1 - ease(t, 5.26, 6.04)),
      flip = invert(t);
    cloud.position.set(
      0.081 * Math.sin(3 * t) + 0.61 * (1 - ease(t, 0, 0.72)),
      1.69,
      0.02,
    );
    cloud.scale.setScalar(ease(t, 0, 0.66) * (1 - ease(t, 5.26, 6.81)));
    umbrella.position.set(0.19, 0.53, 0.15);
    umbrella.scale.setScalar(pop);
    umbrella.rotation.z = 0.24 * pop + 0.16 * flip * Math.sin(13 * t);
    fabric.scale.y = 1 - 1.83 * flip;
    drops.forEach((m, i) => {
      const x = (((i * 7) % 16) - 7.5) * 0.053,
        a = (t * 1.96 + i * 0.371) % 1;
      const cover = pop > 0.8 && flip < 0.6;
      m.visible = t > 0.48 && t < 5.76;
      m.position.set(
        x + 0.05 * Math.sin(t * 3) - 0.048 * a,
        1.55 - a * (cover ? 0.31 : 1.41),
        0.12,
      );
      m.scale.y = (cover ? 0.026 : 0.053) * Math.sin(a * pi);
    });
  };
}

function ninja(root: Parent) {
  const knot = group(root, -0.285, 0.808, 0.08);
  line(
    knot,
    0xe3394b,
    [
      [0, 0, 0],
      [0.193, 0.047, 0],
      [0.351, 0.051, 0],
      [0.507, 0.009, 0],
    ],
    0.028,
  );
  oval(knot, 0xcf3042, 0, 0, 0, 0.057, 0.052, 0.041);
  const ribbons = [-1, 1].map((d) =>
    line(
      knot,
      0xe3394b,
      [
        [0, 0, 0],
        [-0.142, d * 0.046, 0],
        [-0.196, d * 0.035, 0],
        [-0.382, d * 0.11, 0.03],
      ],
      0.023,
    ),
  );
  const streaks = [-1, 1].map((d) =>
    line(
      root,
      0xffbd46,
      [
        [d * 0.34, 0.57, 0.05],
        [d * 0.49, 0.49, 0.08],
        [d * 0.54, 0.36, 0.04],
      ],
      0.016,
    ),
  );
  const dust = Array.from({ length: 7 }, () =>
    oval(root, 0xffd8a5, 0, 0, 0, 0.04, 0.04, 0.04),
  );
  return (t: number) => {
    const slide = slip(t);
    knot.scale.setScalar(ease(t, 0.02, 0.41) * (1 - ease(t, 4.1, 4.97)));
    knot.position.x =
      -0.261 + 0.23 * slide - 0.078 * pulse(t, 2.17, 2.87, 3.67);
    knot.position.y = 0.854 - 0.1 * slide - 0.24 * ease(t, 4.02, 4.9);
    ribbons.forEach(
      (r, i) => (r.rotation.z = 0.15 * Math.sin(9 * t + i) + 0.48 * slide),
    );
    streaks.forEach((m, i) => {
      const a =
        pulse(t, 0.5 + i * 0.7, 0.96 + i * 0.7, 1.23 + i * 0.7) +
        (i ? pulse(t, 2.53, 2.91, 3.26) : 0);
      m.scale.setScalar(a);
      m.rotation.z = 0.39 * (a - 1);
    });
    dust.forEach((m, i) => {
      const a = ease(t, 3.88, 4.64 + i * 0.045);
      m.scale.setScalar(0.088 * Math.sin(a * pi));
      m.position.set(
        (i - 3) * 0.146 * a,
        0.052 + 0.27 * a * (1 - a) * (1 + (i % 3)),
        0.1,
      );
    });
  };
}
function kite(root: Parent) {
  const sail = group(root),
    reel = group(root, 0.188, 0.49, 0.14);
  const corners = [
    [0, 0.294, 0],
    [0.23, 0.04, 0.02],
    [0, -0.324, 0],
    [-0.23, 0.04, 0.02],
  ];
  [0xffc62e, 0xf94e52, 0x2cb7a9, 0xff8a36].forEach((c, i) =>
    facet(sail, c, [corners[i], [0, 0.035, 0.084], corners[(i + 1) % 4]]),
  );
  for (const i of [0, 1])
    line(
      sail,
      0x853e26,
      [corners[i], [0, 0.039, 0.089], corners[i + 2]],
      0.008,
    );
  line(
    sail,
    0xf79834,
    [
      [0, -0.32, 0],
      [0.096, -0.45, 0],
      [-0.018, -0.65, 0],
      [0.053, -0.75, 0],
    ],
    0.008,
  );
  for (const [x, y] of [
    [0.084, -0.43],
    [-0.01, -0.65],
  ]) {
    for (const d of [-1, 1])
      facet(sail, 0xed553d, [
        [x, y, 0.01],
        [x + d * 0.083, y + 0.044, 0],
        [x + d * 0.083, y - 0.044, 0],
      ]);
  }
  oval(reel, 0xb35927, 0, 0, 0, 0.062, 0.047, 0.049);
  box(reel, 0xfaced1, 0, 0, 0.03, 0.056, 0.091, 0.057);
  const string = mesh(
    root,
    new T.CylinderGeometry(0.006, 0.006, 1, 6),
    0xb7793c,
  );
  const delta = new T.Vector3(),
    up = new T.Vector3(0, 1, 0);
  return (t: number) => {
    const paid = ease(t, 0.36, 1.66) * (1 - ease(t, 5.93, 7.23)),
      pull = gust(t);
    const size = ease(t, 0.11, 0.61) * (1 - ease(t, 6.77, 7.59));
    sail.position.set(
      0.19 + paid * (0.19 + 0.13 * Math.cos(3 * t) - 0.38 * pull),
      0.52 + paid * (1.01 + 0.06 * Math.sin(5 * t) + 0.11 * pull),
      0.08,
    );
    sail.rotation.z = 0.22 * Math.sin(4 * t) + 2 * pi * ease(t, 3.13, 3.91);
    sail.scale.setScalar(size * (0.35 + 0.65 * paid));
    reel.scale.setScalar(size);
    reel.rotation.z = t * 5;
    reel.position.y = 0.48 + pull * 0.12;
    delta.subVectors(sail.position, reel.position);
    string.position.lerpVectors(reel.position, sail.position, 0.5);
    string.scale.set(size, delta.length() * size, size);
    string.quaternion.setFromUnitVectors(up, delta.normalize());
  };
}

function plane(root: Parent) {
  const body = group(root, 0, 0.126);
  const nose = [0.796, 0.046, 0.04],
    keel = [-0.294, -0.144, 0.04],
    fold = [-0.59, 0.066, 0.04];
  facet(body, 0xd9dcfa, [nose, keel, fold]);
  const wings = [-1, 1].map((d) => {
    const wing = group(body);
    const outer = [-0.773, 0.098 + 0.115 * d, 0.34 * d];
    facet(wing, d > 0 ? 0xfff3cf : 0xe9eafa, [nose, fold, outer]);
    facet(wing, d > 0 ? 0xffc467 : 0x7baed9, [
      outer,
      [-0.48, 0.061 + 0.078 * d, 0.24 * d],
      nose,
    ]);
    line(wing, 0x8774a5, [outer, nose], 0.006);
    return wing;
  });
  line(body, 0x776893, [fold, keel, nose], 0.009);
  const puffs = Array.from({ length: 6 }, () =>
    oval(root, 0xffdda7, 0, 0, 0, 0.05, 0.05, 0.05),
  );
  return (t: number) => {
    const bank = dip(t);
    body.scale.setScalar(ease(t, 0, 0.85) * (1 - ease(t, 7.04, 7.83)));
    body.rotation.z =
      0.14 * pulse(t, 0.81, 1.98, 3.69) -
      0.34 * bank +
      0.18 * pulse(t, 4.91, 5.92, 6.85);
    body.position.y = 0.14 + 0.035 * Math.sin(t * 5) * pulse(t, 1, 3.15, 6.36);
    wings.forEach(
      (wing, i) =>
        (wing.rotation.x =
          (i ? 1 : -1) *
          (0.34 * Math.sin(12 * t) * bank + 0.64 * (1 - body.scale.x))),
    );
    puffs.forEach((m, i) => {
      const a = ease(t, 6.69, 7.25 + i * 0.12);
      m.position.set(-0.14 - 0.12 * i * a, 0.03 + 0.24 * a * (1 - a), 0.2);
      m.scale.setScalar(0.059 * Math.sin(a * pi));
    });
  };
}
export function propsFor(kind: string, root: Parent) {
  switch (kind) {
    case "pillow_fort":
      return fort(root);
    case "balloon_leaf":
      return flight(root);
    case "chai_stall":
      return stall(root);
    case "juggle":
      return toy(root, true);
    case "catch_leaf":
      return toy(root, false);
    case "doodle":
      return doodle(root);
    case "kite":
      return kite(root);
    case "rain_cloud":
      return rain(root);
    case "paper_plane":
      return plane(root);
    case "ninja":
      return ninja(root);
    default:
      return;
  }
}
