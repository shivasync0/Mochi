import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import * as T from "three";
import { duration } from "./motion.mjs";
const data = readFileSync("../shared/characters/mochi/model.glb");
const { scene, animations } = await new GLTFLoader().parseAsync(
  data.buffer.slice(data.byteOffset, data.byteOffset + data.length),
  "",
);
assert.deepEqual(
  animations.map((a) => a.name),
  Object.keys(duration),
);
const bones = [];
let vertices = 0,
  triangles = 0;
scene.traverse((o) => {
  if (o.isBone) bones.push(o);
  if (!o.isSkinnedMesh) return;
  const { skinWeight: w, skinIndex: j } = o.geometry.attributes;
  vertices += w.count;
  triangles += o.geometry.index.count / 3;
  for (let i = 0; i < w.count; i++) {
    const a = new T.Vector4().fromBufferAttribute(w, i).toArray();
    assert.ok(a.every((x) => x >= 0 && x <= 1));
    assert.ok(Math.abs(a.reduce((s, n) => s + n) - 1) < 1e-5);
    assert.ok(
      new T.Vector4()
        .fromBufferAttribute(j, i)
        .toArray()
        .every((k) => k < o.skeleton.bones.length),
    );
  }
});
assert.equal(bones.length, 32);
console.log({ vertices, triangles, bones: bones.length });
for (const clip of animations) {
  const mixer = new T.AnimationMixer(scene);
  mixer.clipAction(clip).setLoop(T.LoopOnce, 1).play().clampWhenFinished = true;
  const frames = Math.round(clip.duration * 60);
  let error = 0;
  const capture = () => bones.flatMap((b) => b.matrixWorld.toArray());
  let first;
  for (let i = 0; i <= frames; i++) {
    const u = i / frames;
    mixer.setTime(u * clip.duration);
    scene.updateMatrixWorld(true);
    if (i === 0) first = capture();
    if (clip.name === "walk") {
      for (const [side, offset] of [
        ["L", 0],
        ["R", 0.5],
      ]) {
        const phase = (u + offset) % 1;
        if (phase > 0.5) continue;
        const p = scene
          .getObjectByName("Foot_" + side)
          .getWorldPosition(new T.Vector3());
        const target = new T.Vector3(
          side === "L" ? -0.41 : 0.41,
          0.2,
          0.185 - 0.6 * phase,
        );
        error = Math.max(error, p.distanceTo(target));
      }
    }
  }
  const seam = Math.max(...capture().map((n, i) => Math.abs(n - first[i])));
  console.log(clip.name, "contact", error.toFixed(6), "seam", seam.toFixed(5));
  if (!["sit", "sleep"].includes(clip.name)) assert.ok(seam < 0.001);
  assert.ok(error < 0.002);
  mixer.stopAllAction();
}
