import { test } from "node:test";
import assert from "node:assert/strict";
import { Box3 } from "three";
import { createMochi } from "./generated/pets/placeholders/mochi.ts";

test("all surfaces have finite vertices, normals and colors", () => {
  const { root } = createMochi();
  root.traverse((node) => {
    if (!node.isMesh) return;
    for (const attr of Object.values(node.geometry.attributes)) {
      assert.ok(attr.array.every(Number.isFinite), node.geometry.type);
    }
  });
});
test("idle keeps Mochi in frame and animates both eyes, head and tail", () => {
  const { root, update } = createMochi();
  const left = root.getObjectByName("Eye_L"),
    right = root.getObjectByName("Eye_R");
  const tail = root.getObjectByName("Tail"),
    head = root.getObjectByName("Head");
  update(0);
  assert.equal(left.scale.y, 1);
  const start = head.position.y;
  update(1.765);
  assert.ok(left.scale.y < 0.1 && right.scale.y < 0.1);
  assert.notEqual(tail.rotation.z, 0);
  assert.notEqual(head.rotation.z, 0);
  update(2);
  assert.equal(right.scale.y, 1);
  assert.equal(head.position.y, start);
  for (let i = 0; i < 120; i++) {
    update(2 + i * 0.1);
    const { min, max } = new Box3().setFromObject(root, true);
    assert.ok(
      min.x > -1.548 && max.x < 2.412 && min.y > -0.3 && max.y < 3.5,
      JSON.stringify({ min, max }),
    );
  }
});
