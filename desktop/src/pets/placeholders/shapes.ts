import * as T from "three";
type Point = [number, number, number];
export function group(parent: T.Object3D, ...xyz: Point) {
  const g = new T.Group();
  parent.add(g);
  g.position.set(...xyz);
  return g;
}
export function oval(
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
export function cord(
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
