import { feature, sculpt, lipVertex } from "./face.mjs";
import * as T from "three";
import { createMochi } from "../generated/pets/placeholders/mochi.ts";
import { oval } from "../generated/pets/placeholders/shapes.ts";

const V = T.Vector3;
export const sides = [
  ["L", -1],
  ["R", 1],
];
export const tailNames = Array.from(
  { length: 7 },
  (_, i) => "Tail_0" + (i + 1),
);
export function skin() {
  const { root, update } = createMochi(true);
  update(0);
  const part = (name) => root.getObjectByName(name);
  part("Head").rotation.set(0, 0, 0);
  part("Body").position.y += 0.28;
  // A small dark opening and tongue stretch with the jaw for the yawn.
  oval(root, 0x421822, [0, 1.991, 1.001], [0.103, 0.028, 0.013]).name = "Jaw";
  oval(root, 0xeb827c, [0, 1.977, 1.013], [0.064, 0.011, 0.007]).name = "Jaw";
  const rig = new T.Group();
  rig.name = "Mochi";
  const bones = {},
    indices = {},
    rest = {};
  function joint(name, parent, x, y, z) {
    const b = new T.Bone();
    b.name = name;
    rest[name] = new V(x, y, z);
    b.position.copy(rest[name]);
    if (parent) b.position.sub(rest[parent]);
    (bones[parent] ?? rig).add(b);
    indices[name] = Object.keys(bones).length;
    bones[name] = b;
  }
  joint("Root", null, 0, 0, 0);
  joint("Hips", "Root", 0, 0.98, 0);
  joint("Spine", "Hips", 0, 1.19, 0);
  joint("Chest", "Spine", 0, 1.48, 0);
  joint("Neck", "Chest", 0, 1.72, 0);
  joint("Head", "Neck", 0, 2.37, 0.025);
  joint("Jaw", "Head", 0, 2.07, 0.87);
  for (const [s, d] of sides) {
    const x = 0.41 * d;
    const foot = part("Foot_" + s);
    foot.position.set(x, 0.31, 0);
    foot.rotation.set(1.36, 0, 0);
    // Straight bind pose for the two-link leg. The knee bends forward in the clips.
    oval(root, 0x401d1e, [x, 0.775, 0], [0.262, 0.294, 0.25], 20).name =
      "Thigh_" + s;
    oval(root, 0x401d1e, [x, 0.425, 0], [0.218, 0.288, 0.222], 20).name =
      "Shin_" + s;
    joint("UpperLeg_" + s, "Hips", x, 0.98, 0);
    joint("LowerLeg_" + s, "UpperLeg_" + s, x, 0.59, 0);
    joint("Foot_" + s, "LowerLeg_" + s, x, 0.2, 0);
    joint("UpperArm_" + s, "Chest", d * 0.64, 1.45, 0.36);
    joint("LowerArm_" + s, "UpperArm_" + s, d * 0.525, 1.13, 0.46);
    joint("Paw_" + s, "LowerArm_" + s, d * 0.471, 0.97, 0.52);
    joint("Ear_" + s, "Head", d * 0.67, 2.85, -0.07);
    joint("Eyelid_" + s, "Head", d * 0.478, 2.252, 0.824);
    joint("Eye_" + s, "Eyelid_" + s, d * 0.478, 2.252, 0.841);
  }
  const tail = part("Tail");
  tail.position.y += 0.09;
  const path = tail.children[0].geometry.parameters.path;
  const arc = Array.from({ length: 61 }, (_, i) =>
    path.getPointAt(i / 60).add(tail.position),
  );
  tailNames.forEach((name, i) =>
    joint(name, tailNames[i - 1] ?? "Hips", ...arc[i * 10].toArray()),
  );
  root.updateMatrixWorld(true);
  rig.updateMatrixWorld(true);
  const skeleton = new T.Skeleton(Object.values(bones));
  const buckets = new Map();
  function blend(a, b, f) {
    const w = T.MathUtils.smoothstep(f, 0, 1);
    return [a, b, 1 - w, w];
  }
  function weights(label, p, mesh, i) {
    const s = label.slice(-1);
    if (label === "Tail") {
      let u = mesh.geometry.attributes.uv?.getX(i);
      if (u === undefined) {
        let best = Infinity;
        for (let j = 0; j < arc.length; j++) {
          const dist = p.distanceToSquared(arc[j]);
          if (dist < best) {
            best = dist;
            u = j / 60;
          }
        }
      }
      const j = Math.min(5, Math.floor(6 * u));
      return blend(tailNames[j], tailNames[j + 1], 6 * u - j);
    }
    if (label === "Body") {
      if (p.y < 1.2) return blend("Hips", "Spine", (p.y - 0.79) / 0.41);
      return blend("Spine", "Chest", (p.y - 1.2) / 0.31);
    }
    if (label.startsWith("Arm_")) {
      if (p.y > 1.12)
        return blend("LowerArm_" + s, "UpperArm_" + s, (p.y - 1.12) / 0.18);
      return blend("Paw_" + s, "LowerArm_" + s, (p.y - 0.9) / 0.22);
    }
    if (label.startsWith("Eye_")) {
      if (mesh === mesh.parent.children[0]) return ["Eyelid_" + s, label, 1, 0];
      return [label, label, 1, 0];
    }
    if (label.startsWith("Thigh_"))
      return blend("UpperLeg_" + s, "Hips", (p.y - 0.83) / 0.23);
    if (label.startsWith("Shin_"))
      return blend("LowerLeg_" + s, "UpperLeg_" + s, (p.y - 0.53) / 0.2);
    return [label, label, 1, 0];
  }
  // Bake the original model's local transforms and linear colors, batching by finish.
  root.traverse((mesh) => {
    if (!mesh.isMesh) return;
    let parent = mesh;
    while (!parent.name) parent = parent.parent;
    const mat = mesh.material;
    let g = mesh.geometry;
    const hair = mat.side === T.DoubleSide;
    const part = feature(mesh, parent.name);
    const finish = hair
      ? "coat"
      : mat.emissive.getHex()
        ? "light"
        : mat.roughness < 0.4
          ? "gloss"
          : "soft";
    const key = part ? "face_" + finish : finish;
    if (!buckets.has(key))
      buckets.set(key, {
        parts: [],
        pos: [],
        normal: [],
        color: [],
        joints: [],
        weights: [],
        index: [],
      });
    const out = buckets.get(key);
    if (g.type === "SphereGeometry" && !g.attributes.color)
      g = new T.SphereGeometry(1, 16, 9);
    const { position, normal, color } = g.attributes;
    const nmat = new T.Matrix3().getNormalMatrix(mesh.matrixWorld);
    const start = out.pos.length / 3;
    const p = new V(),
      n = new V(),
      c = new T.Color();
    for (let i = 0; i < position.count; i++) {
      if (hair && Math.floor(i / 3) % 4 !== 0) continue;
      p.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld);
      n.fromBufferAttribute(normal, i).applyNormalMatrix(nmat);
      if (color) c.fromBufferAttribute(color, i);
      else c.copy(mat.color);
      if (part) out.parts.push(part === "lip" ? lipVertex(mesh, i) : part);
      out.pos.push(p.x, p.y, p.z);
      out.normal.push(n.x, n.y, n.z);
      out.color.push(c.r, c.g, c.b);
      const [a, b, w, v] = weights(parent.name, p, mesh, i);
      out.joints.push(indices[a], indices[b], 0, 0);
      out.weights.push(w, v, 0, 0);
      if (!g.index) out.index.push(out.pos.length / 3 - 1);
    }
    if (g.index)
      for (const vertex of g.index.array) out.index.push(start + vertex);
  });
  for (const [key, data] of buckets) {
    const geo = new T.BufferGeometry();
    for (const [attr, values] of [
      ["position", data.pos],
      ["normal", data.normal],
      ["color", data.color],
    ])
      geo.setAttribute(attr, new T.Float32BufferAttribute(values, 3));
    geo.normalizeNormals();
    if (data.parts.length) sculpt(geo, data.parts);
    // Orient the tiny coat triangles consistently for standard glTF viewers.
    if (key === "coat") {
      const point = (i) => new V().fromArray(data.pos, 3 * i);
      for (let i = 0; i < data.index.length; i += 3) {
        const origin = point(i);
        const normal = point(i + 1)
          .sub(origin)
          .cross(point(i + 2).sub(origin));
        if (normal.dot(new V().fromArray(data.normal, 3 * i)) < 0) {
          data.index[i] = i + 1;
          data.index[i + 1] = i;
        }
      }
    }
    geo.setIndex(data.index);
    geo.setAttribute("skinIndex", new T.Uint16BufferAttribute(data.joints, 4));
    geo.setAttribute(
      "skinWeight",
      new T.Float32BufferAttribute(data.weights, 4),
    );
    const material = new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: key.endsWith("gloss") ? 0.21 : 0.88,
      side: T.FrontSide,
      emissive: key.endsWith("light") ? 0xfff7ed : 0,
    });
    material.name = key;
    const mesh = new T.SkinnedMesh(geo, material);
    mesh.name = "Mochi_" + key;
    rig.add(mesh);
    mesh.bind(skeleton, new T.Matrix4());
  }

  // Tiny gold spirals follow the real iris joints. They are folded to zero
  // size in every pose except wobble, so normal eye shading stays intact.
  for (const [s, d] of sides) {
    const points = Array.from({ length: 57 }, (_, i) => {
      const a = (i / 56) * 3.95 * Math.PI,
        radius = 0.012 + (0.16 * i) / 56;
      return new V(d * radius * Math.cos(a), radius * Math.sin(a), 0);
    });
    const spiral = new T.Mesh(
      new T.TubeGeometry(new T.CatmullRomCurve3(points), 64, 0.022, 6, false),
      new T.MeshStandardMaterial({
        color: 0xffe591,
        emissive: 0xffb839,
        emissiveIntensity: 0.54,
        roughness: 0.54,
      }),
    );
    spiral.name = "Spiral_" + s;
    spiral.position.set(0, 0, 0.241);
    spiral.scale.setScalar(0);
    bones["Eye_" + s].add(spiral);
  }
  // Rigid frames sit just forward of the real irises on the head joint.
  const glasses = new T.Group();
  glasses.name = "ReadingFrames";
  const acetate = new T.MeshStandardMaterial({
    color: 0x203945,
    roughness: 0.27,
    metalness: 0.18,
  });
  for (const [, d] of sides) {
    const rim = new T.Mesh(new T.TorusGeometry(0.335, 0.036, 8, 36), acetate);
    rim.position.set(d * 0.478, 0, 0);
    glasses.add(rim);
    const arm = new T.Mesh(
      new T.CylinderGeometry(0.03, 0.03, 0.68, 8),
      acetate,
    );
    arm.rotation.x = Math.PI / 2;
    arm.position.set(d * 0.81, 0.035, -0.34);
    glasses.add(arm);
  }
  const bridge = new T.CatmullRomCurve3([
    new V(-0.15, 0.015, 0),
    new V(0, 0.08, 0.04),
    new V(0.15, 0.015, 0),
  ]);
  glasses.add(
    new T.Mesh(new T.TubeGeometry(bridge, 12, 0.033, 8, false), acetate),
  );
  glasses.position.set(0, -0.118, 1.079);
  glasses.scale.setScalar(0);
  bones.Head.add(glasses);
  return { rig, bones };
}
