import * as T from "three";

// Bind-space offsets. Keep morph buffers on facial parts only, never on
// the coat, limbs or hoodie. Skinning happens after these displacements.
export function feature(mesh, label) {
  if (label.startsWith("Eye_"))
    return mesh === mesh.parent.children[0] ? "lid" : "lens";
  if (label === "Jaw")
    return mesh.geometry.type === "TubeGeometry" ? "lip" : "inside";
  return mesh.userData.feature;
}

export function lipVertex(mesh, i) {
  const u = mesh.geometry.attributes.uv.getX(i);
  const center = mesh.geometry.parameters.path
    .getPointAt(u)
    .applyMatrix4(mesh.matrixWorld);
  return { kind: "lip", centerY: center.y };
}
export function sculpt(geo, parts) {
  const vertices = geo.attributes.position;
  const shapes = new Map();
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i),
      y = vertices.getY(i),
      z = vertices.getZ(i);
    const side = Math.sign(x);
    const a = Math.abs(x);
    function offset(name, dx, dy, dz) {
      if (!shapes.has(name))
        shapes.set(name, new Float32Array(vertices.count * 3));
      shapes.get(name).set([dx, dy, dz], 3 * i);
    }
    switch (parts[i].kind ?? parts[i]) {
      case "lid":
      case "lens": {
        const u = (a - 0.478) / 0.24;
        const v = y - 2.252;
        const lid = parts[i] === "lid";
        const inset = lid ? 0.025 : 0.19;
        const closeZ = 0.851 - 0.29 * (a - 0.478) - inset + (z - 0.82) * 0.12;
        // Keep a dark curved lash when the glossy iris and glints recede.
        offset(
          x < 0 ? "blink_left" : "blink_right",
          0,
          -v * (lid ? 0.903 : 0.99) - 0.048 + 0.05 * u * u,
          closeZ - z + (lid ? 0 : 0.145),
        );
        offset(
          "eyes_happy",
          0,
          -v * (lid ? 0.868 : 0.99) + 0.075 - 0.155 * u * u,
          closeZ - z + 0.022,
        );
        offset("eyes_wide", side * 0.033 * u, v * 0.21, 0.018);
        break;
      }
      case "brow": {
        const inner = (0.52 - a) / 0.21;
        offset("brows_up", 0, 0.124, -0.048);
        offset("brows_sad", 0, 0.035 + 0.115 * inner, -0.034 * inner);
        break;
      }
      case "cheek":
        offset(
          "cheeks_puff",
          x * 0.57,
          (y - 2.03) * 0.45,
          0.024 + 0.365 * (z - 0.84),
        );
        offset("mouth_smile", side * 0.023, 0.04, 0);
        break;
      case "lip": {
        const u = Math.min(1, a / 0.153);
        offset("mouth_smile", x * 0.47, 0.132 * u * u - 0.04, 0.013);
        const middle = parts[i].centerY;
        offset("mouth_frown", x * 0.2, 1.985 - 0.091 * u * u - middle, 0.032);
        offset("mouth_open", x * 0.08, -0.011, 0.008);
        offset("pout", -x * 0.36, -0.104 * u, 0.131);
        break;
      }
      case "inside":
        offset("mouth_open", 0.31 * x, 2.8 * (y - 1.992) - 0.058, 0.022);
        offset(
          "mouth_smile",
          0.31 * x,
          0.034 * (a / 0.103) ** 2 - 0.027,
          0.015,
        );
        offset("mouth_frown", -0.72 * x, -0.82 * (y - 1.992), -0.074);
        offset("pout", -0.24 * x, 0.67 * (y - 1.992) - 0.025, 0.145);
    }
  }
  geo.morphTargetsRelative = true;
  geo.morphAttributes.position = Array.from(shapes, ([name, values]) => {
    const attr = new T.BufferAttribute(values, 3);
    attr.name = name;
    return attr;
  });
}
