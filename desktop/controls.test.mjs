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
