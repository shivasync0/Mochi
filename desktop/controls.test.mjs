import { test } from "node:test";
import assert from "node:assert/strict";
import { runs } from "./src/outline.ts";
test("alpha outline leaves holes and padding open, including the last row", () => {
  const mask = new Uint8ClampedArray(5 * 3 * 4);
  for (const i of [1, 2, 4, 10, 11, 12]) mask[4 * i + 3] = 1;
  assert.deepEqual(runs(mask, 5, 3), [
    [0, 1, 3],
    [0, 4, 5],
    [2, 0, 3],
  ]);
});

import { bounds, destination } from "./src/screens.ts";
test("mixed DPI work areas, negative origins and unplugging the selected display", () => {
  const main = { name: "main" };
  const side = {
    name: "side",
    scaleFactor: 1.5,
    workArea: {
      position: { x: -1920, y: -100 },
      size: { width: 1920, height: 1000 },
    },
  };
  assert.equal(destination([main, side], "side", main), side);
  assert.equal(destination([main], "side", main), main);
  assert.deepEqual(bounds(side, 312, 272), {
    left: -1920,
    top: -100,
    right: -312,
    floor: 652,
    dpi: 1.5,
  });
});
