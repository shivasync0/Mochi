import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { Scene } from "./presence";
import { disposeTree } from "../generated/pets/loader";

const pi = Math.PI;
const ease = (t: number, a: number, b: number) =>
  T.MathUtils.smoothstep(t, a, b);
const pulse = (t: number, a: number, b: number, c: number) =>
  ease(t, a, b) * (1 - ease(t, b, c));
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

export function perform(canvas: HTMLCanvasElement, scene: Scene) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
  const root = new T.Scene();
  const width = canvas.clientWidth / scene.height,
    h = canvas.clientHeight / scene.height;
  const camera = new T.OrthographicCamera(
    -width / 2,
    width / 2,
    h - 0.126,
    -0.126,
    0.01,
    12,
  );
  camera.position.z = 4;
  root.add(new T.HemisphereLight(0xfff7e9, 0xffdcbd, 1.85));
  const key = new T.DirectionalLight(0xfff5e8, 2.1);
  key.position.set(-3, 5, 4);
  root.add(key);
  const props = group(root);
  const update =
    scene.kind === "chai_stall"
      ? stall(props)
      : scene.kind === "pillow_fort"
        ? fort(props)
        : scene.kind === "balloon_leaf"
          ? flight(props)
          : toy(props, scene.kind === "juggle");
  let frame = 0,
    last = -1;
  const draw = () => {
    const elapsed = (Date.now() - scene.start) / 1000;
    if (elapsed - last >= 1 / 32) {
      update(elapsed);
      renderer.render(root, camera);
      last = elapsed;
    }
    if (elapsed < 8.1) frame = requestAnimationFrame(draw);
  };
  draw();
  return () => {
    cancelAnimationFrame(frame);
    disposeTree(props);
    renderer.dispose();
    renderer.forceContextLoss();
  };
}
