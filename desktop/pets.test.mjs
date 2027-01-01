import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import * as T from "three";
import { catalog } from "./generated/pets/catalog.ts";
import { loadPet, selection, release, readModel } from "./generated/pets/loader.ts";

const configs = Object.fromEntries(
  readdirSync("generated/characters").map((id) => {
    const path = "generated/characters/" + id + "/config.json";
    return [path, JSON.parse(readFileSync(path, "utf8"))];
  }),
);
test("discover a seventh character without registering it", () => {
  const extra = {
    ...configs["generated/characters/pip/config.json"],
    name: "Test",
    order: 1000,
  };
  const match = catalog(
    { ...configs, "generated/characters/new/config.json": extra },
    { "generated/characters/new/model.glb": "local.glb" },
  ).find((p) => p.id === "new");
  assert.equal(match.model, "local.glb");
});
for (const profile of catalog(configs, {}).filter((p) => p.order <= 6)) {
  test(profile.name + " animates and stays in frame", async () => {
    const create = (
      await import("./generated/pets/placeholders/" + profile.placeholder + ".ts")
    ).default;
    const pet = await loadPet(profile, new AbortController().signal, async () =>
      create(),
    );
    const box = new T.Box3();
    const camera = new T.OrthographicCamera(-1.98, 1.98, 1.98, -1.98, 0.1, 30);
    camera.position.set(0, 2.45, 10);
    camera.lookAt(0, 1.54, 0);
    const center = box.setFromObject(pet.root, true).getCenter(new T.Vector3());
    camera.position.x = center.x;
    camera.updateMatrixWorld();
    const view = new T.Group();
    view.matrixAutoUpdate = false;
    view.matrix.copy(camera.matrixWorldInverse);
    view.add(pet.root);
    let first,
      changed = false;
    for (let i = 0; i < 50; i++) {
      pet.update(i * 0.16);
      view.updateMatrixWorld(true);
      box.setFromObject(view, true);
      assert.ok(
        Math.max(
          Math.abs(box.min.x),
          Math.abs(box.min.y),
          Math.abs(box.max.x),
          Math.abs(box.max.y),
        ) < 1.98,
        JSON.stringify(box),
      );
      first ??= box.clone();
      changed ||= !box.equals(first);
    }
    assert.ok(changed);
    release(pet);
  });
}
test("discard stale loads and release resources before the next pet starts", async () => {
  const events = [];
  const select = selection(
    async (id) => {
      events.push("load " + id);
      const root = new T.Group();
      const map = new T.Texture();
      const mesh = new T.Mesh(
        new T.BoxGeometry(),
        new T.MeshBasicMaterial({ map }),
      );
      root.add(mesh);
      for (const item of [mesh.geometry, mesh.material, map])
        item.addEventListener("dispose", () => events.push("free " + id));
      return { root, id };
    },
    (p) => {
      if (p) events.push("show " + p.id);
    },
    (e) => {
      throw e;
    },
  );
  const first = select("A");
  await Promise.resolve();
  select("B");
  await select("C");
  await first;
  await select("D");
  await select();
  assert.deepEqual(events, [
    "load A",
    "free A",
    "free A",
    "free A",
    "load C",
    "show C",
    "free C",
    "free C",
    "free C",
    "load D",
    "show D",
    "free D",
    "free D",
    "free D",
  ]);
});
test("a broken GLB falls back to a scaled placeholder", async (t) => {
  t.mock.method(console, "warn", () => {});
  const pet = await loadPet(
    { model: "data:application/octet-stream;base64,AAAAAA==", scale: 0.75 },
    new AbortController().signal,
    async () => ({ root: new T.Group() }),
  );
  assert.equal(console.warn.mock.callCount(), 1);
  assert.equal(pet.root.scale.x, 0.75);
  release(pet);
});
test("parse an embedded GLB triangle and normalize its height", async () => {
  const scene = {
    asset: { version: "2.0" },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ mesh: 0 }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0 } }] }],
    accessors: [
      {
        bufferView: 0,
        type: "VEC3",
        componentType: 5126,
        count: 3,
        max: [1, 1, 0],
        min: [0, 0, 0],
      },
    ],
    bufferViews: [{ buffer: 0, byteLength: 36 }],
    buffers: [{ byteLength: 36 }],
  };
  const json = JSON.stringify(scene);
  const chunk = Buffer.from(json.padEnd(Math.ceil(json.length / 4) * 4));
  const header = (...values) => Buffer.from(new Uint32Array(values).buffer);
  const file = Buffer.concat([
    header(0x46546c67, 2, 28 + chunk.length + 36, chunk.length, 0x4e4f534a),
    chunk,
    header(36, 0x004e4942),
    Buffer.from(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]).buffer),
  ]);
  const pet = await readModel(
    file.buffer.slice(file.byteOffset, file.byteOffset + file.length),
  );
  pet.update(0.1);
  assert.equal(new T.Box3().setFromObject(pet.root).max.y, 3.23);
  release(pet);
});


import { posePreview, Spring } from "./generated/engine/motion.ts";

test("procedural feet stay planted through each stance", async () => {
  for (const id of ["byte", "noodle", "pip", "ziggy", "ember"]) {
    const create = (await import("./generated/pets/placeholders/" + id + ".ts")).default;
    const pet = create();
    const pose = posePreview(pet);
    const p = new T.Vector3();
    const four=["ziggy","noodle"].includes(id);
    for(let frame=72;frame<144;frame++){
      const t=frame/60;
      pet.update(t);
      pose("walk",t,t,1/60,0,0);
      for(const end of four?["Step","Front"]:["Step"]){
        const fore=end==="Front";
        for(const side of ["L","R"]){
          const phase=(frame/72+(side==="L"?0:.5)+(fore?.75:0))%1;
          const stance=four?.6:.5;
          const z=fore?(id==="noodle"?.029:0):four?(id==="ziggy"?-.53:-.85):0;
          const y=fore&&id==="noodle"?-.35:0;
          pet.root.getObjectByName(end+"_"+side).getWorldPosition(p);
          if(phase<=stance){
            assert.ok(Math.abs(p.y-y)<1e-6,id);
            assert.ok(Math.abs(p.z-z-(four?1:.6)*(stance/2-phase))<1e-6,id);
          }else if(Math.abs(phase-(1+stance)/2)<.008)assert.ok(p.y>y+.12,id);
        }
      }
    }
  }
});

test("secondary motion settles at low frame rates", () => {
  const spring = new Spring(190, 11);
  spring.v = 3;
  for (let i = 0; i < 30; i++) spring.tick(0, 1 / 15);
  assert.ok(Math.abs(spring.x) < 0.001);
});
