import { test } from "node:test";
import assert from "node:assert/strict";
import { duration, frame, clock } from "./app/how-it-works/timeline.ts";

test("each tour finishes once and rewinds to a clean start", () => {
  for (const step of Object.keys(duration)) {
    let completions = 0,
      previous = 0;
    for (let tick = 0; tick <= duration[step] * 30; tick++) {
      const current = frame(step, tick / (duration[step] * 30));
      assert.ok(current.progress >= previous && current.progress <= 1);
      if (current.done && previous < 1) completions++;
      previous = current.progress;
    }
    assert.equal(completions, 1);
    assert.equal(frame(step, 0).progress, 0);
    assert.equal(frame(step, 0).action, "idle");
  }
});
test("the accelerated timer goes from focus to break", () => {
  assert.equal(clock(0), "00:00");
  assert.equal(frame("focus", 0).time, "25:00");
  assert.equal(frame("focus", 0.5).action, "sit");
  assert.equal(frame("focus", 0.7999).time, "00:01");
  assert.equal(frame("focus", 0.8).time, "05:00");
  assert.equal(frame("focus", 1).action, "happy");
});
test("XP fills before the level changes", () => {
  assert.equal(frame("level", 0.1).xp, 70);
  assert.equal(frame("level", 0.61).done, false);
  assert.equal(frame("level", 0.62).xp, 100);
  assert.equal(frame("level", 0.62).done, true);
});
