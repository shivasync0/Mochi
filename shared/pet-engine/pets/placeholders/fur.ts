import * as T from "three";

type Paint = (x: number, y: number, z: number) => T.Color;
// Paint in unit-sphere coordinates so the short guard hairs match the underlying coat.
export function coat(
  mesh: T.Mesh<T.SphereGeometry>,
  paint: Paint,
  count: number,
  length: number,
) {
  const positions: number[] = [],
    normals: number[] = [],
    colors: number[] = [],
    base: number[] = [];
  const source = mesh.geometry.getAttribute("position");
  for (let i = 0; i < source.count; i++) {
    const c = paint(source.getX(i), source.getY(i), source.getZ(i));
    base.push(c.r, c.g, c.b);
  }
  mesh.geometry.setAttribute("color", new T.Float32BufferAttribute(base, 3));
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
  mesh.material = mat;
  let seed = 761;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  for (let i = 0; i < count; i++) {
    const y = random() * 2 - 1,
      a = random() * Math.PI * 2,
      r = Math.sqrt(1 - y * y);
    const x = r * Math.cos(a),
      z = r * Math.sin(a);
    const n = new T.Vector3(x, y, z);
    const dir = new T.Vector3(x * 1.8, y - 0.42, z * 0.36)
      .normalize()
      .addScaledVector(n, 0.5);
    const tip = n
      .clone()
      .addScaledVector(dir, length * (0.45 + 0.55 * random()));
    const side = new T.Vector3()
      .crossVectors(dir, n)
      .normalize()
      .multiplyScalar(length * 0.19);
    const c = paint(x, y, z).multiplyScalar(0.76 + 0.42 * random());
    for (const p of [n.clone().add(side), n.clone().sub(side), tip]) {
      positions.push(p.x, p.y, p.z);
      normals.push(x, y, z);
      colors.push(c.r, c.g, c.b);
    }
  }
  strands(mesh, positions, normals, colors);
}
export function addTailFur(
  parent: T.Group,
  tube: T.TubeGeometry,
  path: T.CatmullRomCurve3,
) {
  const positions: number[] = [],
    normals: number[] = [],
    colors: number[] = [];
  const attr = tube.attributes;
  let seed = 54;
  const rng = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (
    let i = 0;
    i < attr.position.count - tube.parameters.radialSegments - 1;
    i++
  ) {
    const u = attr.uv.getX(i);
    const n = new T.Vector3().fromBufferAttribute(attr.normal, i);
    const tangent = path.getTangentAt(u);
    const across = new T.Vector3().crossVectors(n, tangent).normalize();
    for (let j = 0; j < 3; j++) {
      const p = new T.Vector3()
        .fromBufferAttribute(attr.position, i)
        .addScaledVector(across, (rng() - 0.5) * 0.06)
        .addScaledVector(tangent, (rng() - 0.5) * 0.024);
      const tip = p
        .clone()
        .addScaledVector(tangent, 0.04 + rng() * 0.047)
        .addScaledVector(n, 0.012 + 0.025 * rng());
      const shade = 0.72 + 0.51 * rng();
      for (const v of [
        p.clone().addScaledVector(across, 0.008),
        p.clone().addScaledVector(across, -0.008),
        tip,
      ]) {
        positions.push(v.x, v.y, v.z);
        normals.push(n.x, n.y, n.z);
        colors.push(
          attr.color.getX(i) * shade,
          attr.color.getY(i) * shade,
          attr.color.getZ(i) * shade,
        );
      }
    }
  }
  strands(parent, positions, normals, colors);
}
function strands(
  mesh: T.Object3D,
  positions: number[],
  normals: number[],
  colors: number[],
) {
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute("normal", new T.Float32BufferAttribute(normals, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  // Keep smooth normals on both sides of each fine tuft.
  const hair = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
  hair.side = T.DoubleSide;
  hair.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <normal_fragment_begin>",
      "#include <normal_fragment_begin>\n normal *= faceDirection;",
    );
  };
  mesh.add(new T.Mesh(geo, hair));
}
