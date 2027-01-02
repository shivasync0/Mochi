import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import * as T from "three";
import { stride } from "./walk.mjs";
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
const shapes = new Set();
const bones = [];
let vertices = 0,
  triangles = 0;
scene.traverse((o) => {
  if (o.isBone) bones.push(o);
  if (!o.isSkinnedMesh) return;
  for (const [name, index] of Object.entries(o.morphTargetDictionary ?? {})) {
    const offsets = o.geometry.morphAttributes.position[index];
    assert.equal(offsets.count, o.geometry.attributes.position.count);
    assert.ok(offsets.array.every(Number.isFinite));
    assert.ok(
      offsets.array.some((v) => Math.abs(v) > 1e-5),
      name,
    );
    shapes.add(name);
  }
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
assert.deepEqual(
  shapes,
  new Set([
    "blink_left",
    "blink_right",
    "eyes_wide",
    "eyes_happy",
    "brows_up",
    "brows_sad",
    "mouth_smile",
    "mouth_frown",
    "mouth_open",
    "pout",
    "cheeks_puff",
  ]),
);
assert.equal(bones.length, 32);
console.log({ vertices, triangles, bones: bones.length, shapes: shapes.size });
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
    if (i === 0 || i === frames || (clip.name === "wobble" && i === 60)) {
      for (const side of ["L", "R"]) {
        const spiral = scene.getObjectByName("Spiral_" + side);
        assert.ok(spiral?.isMesh);
        assert.equal(spiral.parent.name, "Eye_" + side);
        assert.equal(
          spiral.scale.x,
          clip.name === "wobble" && i === 60 ? 1 : 0,
        );
      }
    }
    if (i === 0 || i === 120 || i === frames) {
      const glasses = scene.getObjectByName("ReadingFrames");
      assert.equal(glasses.parent.name, "Head");
      assert.equal(glasses.scale.x, clip.name === "study" && i > 0 ? 1 : 0);
    }
    if (clip.name === "walk") {
      for (const fore of [false, true])
        for (const side of ["L", "R"]) {
          const phase = (u + (side === "R" ? 0.5 : 0) + (fore ? 0.75 : 0)) % 1;
          if (phase > 0.6) continue;
          const paw = scene.getObjectByName((fore ? "Paw_" : "Foot_") + side);
          const edge = phase < 0.3 ? -0.06 : 0.085;
          const p = paw.localToWorld(
            new T.Vector3(0, fore ? -0.269 : -0.219, edge),
          );
          const target = new T.Vector3(
            (side === "L" ? -1 : 1) * (fore ? 0.54 : 0.41),
            0,
            (fore ? 0.5 : -0.46) + stride * (0.3 - phase) + edge,
          );
          error = Math.max(error, p.distanceTo(target));
        }
    }
  }
  const seam = Math.max(...capture().map((n, i) => Math.abs(n - first[i])));
  console.log(clip.name, "contact", error.toFixed(6), "seam", seam.toFixed(5));
  if (
    ![
      "sit",
      "study",
      "sleep",
      "wake",
      "tail_hug",
      "belly_up",
      "sitting_nap",
    ].includes(clip.name)
  )
    assert.ok(seam < 0.001);
  assert.ok(error < 0.002);
  mixer.stopAllAction();
}
