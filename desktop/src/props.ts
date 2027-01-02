import * as T from "three";
import { propsFor } from "./meshes.ts";
import type { Scene } from "./presence";
import { disposeTree } from "../generated/pets/loader";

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
  const props = new T.Group();
  root.add(props);
  const update = propsFor(scene.kind, props);
  if (!update) {
    renderer.dispose();
    renderer.forceContextLoss();
    return () => {};
  }
  if (scene.direction === -1) props.scale.x = -1;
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
