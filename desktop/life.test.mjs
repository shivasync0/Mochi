import { posePreview } from "./generated/engine/motion.ts";
import { reactions, tapMotion } from "./generated/engine/reactions.ts";
import { duration, expression } from "./generated/engine/personality.ts";
import { disposition } from "./generated/engine/disposition.ts";
import { faceRig } from "./generated/engine/face.ts";
import { turnPrep, impact } from "./generated/engine/gait.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { readModel, release } from "./generated/pets/loader.ts";
import { Vector3 } from "three";

async function model() {
  const b = readFileSync("generated/characters/mochi/model.glb");
  return readModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
}

test("a glance leads with eyes, then head, then chest", async () => {
  const pet = await model();
  const part = (id) => pet.root.getObjectByName(id);
  const frame = (i) => {
    pet.update(i / 60, 1 / 60);
    pet.follow(i / 60, 1 / 60, 1, 0, "idle", 0);
    return [
      part("Eye_L").position.x / 0.03,
      part("Head").rotation.y / 0.217,
      part("Chest").rotation.y / 0.081,
    ];
  };
  const first = frame(1);
  assert.ok(first[0] > 0.08 && first[1] < 0.02 && first[2] < 0.002);
  for (let i = 2; i < 16; i++) frame(i);
  const next = frame(16);
  assert.ok(next[0] > next[1] && next[1] > next[2] && next[2] > 0);
  release(pet);
});

test("breathing continues in a held sit and a paused walk keeps the paws still", async () => {
  const pet = await model();
  const part = (id) => pet.root.getObjectByName(id);
  pet.play("sit");
  const heights = [];
  for (let i = 1; i <= 240; i++) {
    pet.update(i / 30, 1 / 30);
    pet.follow(i / 30, 1 / 30, 0, 0, "sit", 0);
    if (i > 90) heights.push(part("Chest").scale.y);
  }
  assert.ok(Math.max(...heights) - Math.min(...heights) > 0.032);
  pet.play("walk");
  const contacts = ["Paw_L", "Paw_R", "Foot_L", "Foot_R"].map(part);
  let start;
  for (let i = 0; i < 120; i++) {
    pet.update(8, 1 / 30);
    pet.follow(8, 1 / 30, 0.4, 0.27, "walk", 0);
    const current = contacts.map((b) => b.getWorldPosition(new Vector3()));
    if (i === 12) start = current;
    if (i > 12)
      current.forEach((p, j) => assert.ok(p.distanceTo(start[j]) < 1e-6));
  }
  release(pet);
});

test("a directional glance and weight shift precede a turn and impact is bounded", () => {
  for (const side of [-1, 1]) {
    assert.equal(turnPrep(0.04, side).gaze, side);
    assert.equal(turnPrep(0.18, side).turn, false);
    assert.equal(turnPrep(0.18, side).load, side);
    assert.equal(turnPrep(0.2, side).turn, true);
    assert.ok(Math.abs(turnPrep(0.5, side).load) < 0.001);
  }
  assert.ok(impact(80) < impact(800));
  assert.equal(impact(1200), impact(3000));
});

test("surprise goes eyes, ears, hop, exhale and sadness reaches the tail last", async () => {
  const pet = await model(),
    rig = faceRig(pet.root, () => 1);
  const mesh = pet.root.getObjectByName("Mochi_face_soft");
  const read = (k) => mesh.morphTargetInfluences[mesh.morphTargetDictionary[k]];
  const sample = (mood, dt) => {
    const beat = rig.apply(mood, dt);
    const angle = (n) => pet.root.getObjectByName(n).rotation.z;
    const out = {
      wide: read("eyes_wide"),
      brows: read("brows_sad"),
      ear: angle("Ear_R"),
      tail: angle("Tail_04"),
      hop: beat.hop,
    };
    rig.restore();
    return out;
  };
  const first = sample("Surprised", 0.082);
  assert.ok(first.wide > 0.2 && first.ear === 0 && first.hop === 0);
  assert.ok(sample("Surprised", 0.18).ear > 0.1);
  assert.ok(sample("Surprised", 0.205).hop > 0.14);
  assert.ok(sample("Surprised", 0.77).wide < 0.1);
  sample("Neutral", 0.5);
  const drop = sample("Sad", 0.091);
  assert.ok(drop.ear < 0 && drop.brows === 0 && drop.tail === 0);
  assert.ok(sample("Sad", 0.18).brows > 0.5);
  assert.ok(sample("Sad", 0.35).tail > 0.29);
  release(pet);
});

test("affection builds slowly, fatigue slows steps and a nap restores energy", () => {
  const state = disposition();
  state.event("cuddle");
  state.tick(0.1, "idle", true);
  assert.equal(state.delight, 0);
  for (let i = 0; i < 60; i++) state.tick(0.1, "idle", true);
  assert.ok(state.delight > 0.68);
  let yawn = false;
  for (let i = 0; i < 2500; i++) yawn = state.tick(0.1, "idle", true) || yawn;
  assert.ok(yawn && state.pace < 0.81 && state.fatigue > 0.7);
  for (let i = 0; i < 460; i++)
    assert.equal(state.tick(0.1, "sleep", false), false);
  assert.ok(state.pace > 0.98);
});

test("all gestures draw three takes before reusing one, even at bag boundaries", () => {
  for (const r of [0, 0.29, 0.73, 0.99999]) {
    const chooser = reactions(() => r);
    assert.ok(chooser.latency() >= 0.1 && chooser.latency() <= 0.3);
    for (const kind of [
      ...Object.keys(duration),
      "hop",
      "spin",
      "bow",
      "wiggle",
    ]) {
      let last;
      for (let round = 0; round < 12; round++) {
        const seen = new Set();
        for (let i = 0; i < 3; i++) {
          const choice = chooser.take(kind);
          assert.notEqual(choice, last);
          seen.add(choice);
          last = choice;
        }
        assert.equal(seen.size, 3);
      }
    }
  }
});

test("each take changes actual animation and releases its additive pose", async () => {
  const pet = await model();
  const layer = expression(pet.root);
  const part = (n) => pet.root.getObjectByName(n).quaternion.toArray();
  for (const [name, seconds] of Object.entries(duration)) {
    const frame = (take, time) => {
      const o = layer.apply(name, time, 1, false, take);
      const values = [
        ...Object.values(o),
        ...part("Head"),
        ...part("Ear_L"),
        ...part("UpperArm_L"),
      ];
      layer.restore();
      assert.ok(values.every(Number.isFinite));
      return values;
    };
    const poses = [0, 1, 2].map((take) => {
      const samples = [];
      for (let i = 1; i < 20; i++)
        samples.push(...frame(take, (i * seconds) / 20));
      return samples.map((v) => v.toFixed(4)).join();
    });
    assert.equal(new Set(poses).size, 3, name);
  }
  for (let i = 0; i < 4; i++) {
    const takes = [0, 1, 2].map((t) => JSON.stringify(tapMotion(i, 0.289, t)));
    assert.equal(new Set(takes).size, 3);
    assert.equal(tapMotion(i, 1, 0).phase, 1);
  }
  release(pet);
});

test("all five procedural pets direct their eyes before head and body without accumulating offsets", async () => {
  for (const id of ["byte", "noodle", "pip", "ziggy", "ember"]) {
    const pet = (
      await import("./generated/pets/placeholders/" + id + ".ts")
    ).default();
    const pose = posePreview(pet);
    const head = pet.root.getObjectByName("Head"),
      eye = pet.root.getObjectByName("Pupil0");
    const origin = eye.position.x;
    for (let i = 1; i <= 36; i++) {
      const t = i / 60;
      pet.update(t);
      const before = head.rotation.y;
      pose("idle", t, t, 1 / 60, 1, 0);
      const gx = (eye.position.x - origin) / 0.027,
        hx = (head.rotation.y - before) / 0.25,
        bx = head.parent.rotation.y / 0.07;
      if (i === 1) assert.ok(gx > 0.08 && hx < 0.02 && bx < 0.002, id);
      if (i === 16) assert.ok(gx > hx && hx > bx && bx > 0, id);
      assert.ok(Math.abs(eye.position.x - origin) < 0.041, id);
    }
    release(pet);
  }
});
