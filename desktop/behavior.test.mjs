import { faceRig, moods, moodFor } from "./generated/engine/face.ts";
import { frameFor, petHeight } from "./src/size.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { pick, session, minute, touch } from "./src/routine.ts";
import { travel, stroll } from "./generated/engine/gait.ts";
import { duration, expression } from "./generated/engine/personality.ts";
import { readModel, release } from "./generated/pets/loader.ts";

test("acceleration and braking reach the exact target even for a short last step", () => {
  for (const distance of [1, 9, 155, 1100]) {
    const at = travel(distance, 68);
    let end = 0;
    for (let i = 0; i <= 1900; i++) {
      const value = at(i * 0.017);
      assert.ok(value >= end && value - end <= 68 * 0.017 + 0.00001);
      end = value;
    }
    assert.equal(at(-1), 0);
    assert.equal(end, distance);
    assert.ok(at(0.001) < 0.001);
  }
});

test("no consecutive automatic repeats and no tail chase for pets without tails", () => {
  for (const special of [false, true])
    for (const tail of [false, true]) {
      let last = "";
      for (let i = 0; i < 100; i++) {
        const next = pick(last, special, tail, () => i / 100);
        assert.notEqual(next, last);
        if (!tail) assert.notEqual(next, "dizzy");
        last = next;
      }
    }
});

test("slow strokes, single clicks and clusters of pokes have different thresholds", () => {
  const detect = touch();
  assert.equal(detect.rub(0, 500), false);
  for (let i = 0; i < 9; i++) assert.equal(detect.rub(700 + i * 40, 16), false);
  assert.equal(detect.rub(1100, 16), true);
  assert.deepEqual(
    [100, 1000, 1280, 1510, 3000].map((t) => detect.poke(t)),
    [false, false, false, true, false],
  );
});

test("work and break use deadlines even if a tick arrives late", () => {
  assert.deepEqual(session(0, 0), { working: true, text: "Focus 25:00" });
  assert.equal(session(0, 25 * minute - 1).text, "Focus 0:01");
  assert.deepEqual(session(0, 25 * minute), {
    working: false,
    text: "Break 5:00",
  });
  assert.equal(session(0, 27 * minute + 2500).text, "Break 2:58");
  assert.equal(session(0, 30 * minute), null);
});

test("Mochi sleeps through two turns, breathes, then blinks awake", async () => {
  const file = readFileSync("generated/characters/mochi/model.glb");
  const pet = await readModel(
    file.buffer.slice(file.byteOffset, file.byteOffset + file.length),
  );
  const bone = (n) => pet.root.getObjectByName(n);
  const dt = 1 / 30;
  let t = 0,
    angle = 0,
    prev = 0,
    low = Infinity,
    high = 0;
  pet.play("sleep");
  for (let i = 0; i < 570; i++) {
    t += dt;
    pet.update(t, dt);
    pet.follow(t, dt, 0, 0, "sleep", 0);
    const q = bone("Root").quaternion;
    const a = 2 * Math.atan2(q.y, q.w);
    angle += Math.atan2(Math.sin(a - prev), Math.cos(a - prev));
    prev = a;
    if (t > 14) {
      const h = bone("Chest").scale.y;
      low = Math.min(h, low);
      high = Math.max(h, high);
      assert.ok(bone("Eyelid_R").scale.y < 0.08);
    }
  }
  assert.ok(Math.abs(angle - 4 * Math.PI) < 0.001);
  assert.ok(high - low > 0.04);
  pet.play("idle");
  const eyes = [];
  for (let i = 0; i < 105; i++) {
    pet.update((t += dt), dt);
    eyes.push(bone("Eyelid_L").scale.y);
  }
  assert.ok(
    eyes[4] < 0.1 && eyes[40] > 0.9 && eyes[46] < 0.15 && eyes[100] > 0.9,
  );
  const face = expression(pet.root);
  const head = bone("Head").quaternion.clone();
  for (const [name, seconds] of Object.entries(duration)) {
    for (let time = 0; time < seconds; time += 0.05) {
      assert.ok(
        Object.values(face.apply(name, time, 1)).every(Number.isFinite),
      );
      face.restore();
      assert.deepEqual(bone("Head").quaternion.toArray(), head.toArray());
    }
  }
  release(pet);
});

test("focus stops roaming, yields the window, dozes once and dances at the break", async (t) => {
  const { mockWindows, mockIPC, clearMocks } =
    await import("@tauri-apps/api/mocks");
  const { roam } = await import("./src/roam.ts");
  const controller = new AbortController();
  const events = [];
  const native = [];
  const canvas = new EventTarget();
  const stage = {
    play: (name) => events.push(name),
    perform: (name) => events.push(name),
    walk: () => events.push("walk"),
    faceFront() {},
    look() {},
    hasTail: () => true,
  };
  let tick,
    now = 0;
  t.mock.method(Date, "now", () => now);
  globalThis.window = Object.assign(new EventTarget(), {
    setInterval(fn, ms) {
      if (ms === 500) tick = fn;
      return 0;
    },
    setTimeout() {
      return 0;
    },
  });
  globalThis.cancelAnimationFrame = () => {};
  t.after(() => {
    controller.abort();
    clearMocks();
    delete globalThis.window;
    delete globalThis.cancelAnimationFrame;
  });
  mockWindows("main");
  mockIPC((cmd, args) => {
    const position = { x: 0, y: 0 },
      size = { width: 1920, height: 1080 };
    if (cmd.endsWith("available_monitors")) return [];
    if (cmd.endsWith("primary_monitor")) return null;
    if (cmd.endsWith("current_monitor"))
      return { position, size, scaleFactor: 1, workArea: { position, size } };
    if (cmd.endsWith("outer_size")) return { width: 340, height: 340 };
    if (cmd.endsWith("outer_position")) return position;
    if (
      cmd.endsWith("set_ignore_cursor_events") ||
      cmd.endsWith("set_always_on_top")
    )
      native.push([cmd.split("|")[1], args.value]);
  });
  let timer;
  const prefs = { locked: false, parked: false, monitor: "" };
  const { progress } = await import("./src/progress.ts");
  await roam(
    canvas,
    stage,
    68,
    "mochi",
    controller.signal,
    (value) => (timer = value),
    prefs,
  );
  const key = (k) =>
    window.dispatchEvent(Object.assign(new Event("keydown"), { key: k }));
  key("f");
  key("w");
  key("p");
  key("z");
  assert.deepEqual(events, ["sit"]);
  assert.deepEqual(native, [
    ["set_ignore_cursor_events", true],
    ["set_always_on_top", false],
  ]);
  now = 22 * minute;
  tick();
  tick();
  assert.deepEqual(events, ["sit", "doze"]);
  now = 25 * minute;
  tick();
  tick();
  assert.equal(timer.text, "Break 5:00");
  assert.equal(progress.read("mochi").xp, 30);
  assert.deepEqual(events, ["sit", "doze", "dance"]);
  assert.deepEqual(native.slice(2), [
    ["set_ignore_cursor_events", false],
    ["set_always_on_top", true],
  ]);
  const resume = () =>
    window.dispatchEvent(
      new CustomEvent("mochi-control", { detail: "resume", cancelable: true }),
    );
  assert.equal(resume(), false);
  assert.equal(timer.text, "Focus 25:00");
  assert.equal(resume(), true);
  now = 55 * minute;
  tick();
  assert.equal(timer, null);
  assert.equal(progress.read("mochi").xp, 60);
  key("w");
  assert.equal(events.at(-1), "walk");
  const command = (detail) =>
    window.dispatchEvent(new CustomEvent("mochi-control", { detail }));
  prefs.parked = true;
  command("park");
  const n = events.length;
  key("w");
  assert.equal(events.length, n);
  prefs.locked = true;
  command("lock");
  command("focus");
  command("focus");
  assert.equal(timer, null);
  assert.deepEqual(native.at(-2), ["set_ignore_cursor_events", true]);
  prefs.locked = false;
  command("lock");
  assert.deepEqual(native.at(-2), ["set_ignore_cursor_events", false]);
});

test("a sniff pauses travel on a support phase and resumes without a step jump", () => {
  const { at, pauseAt } = stroll(210, 68, 70, 2.3);
  const planted = at(pauseAt);
  assert.equal(planted, 108.5);
  assert.equal(at(pauseAt + 2.28), planted);
  assert.ok(at(pauseAt + 2.31) - planted < 0.001);
  assert.equal(at(10), 210);
});

test("saved heights stay within range and logical frames leave room for motion", () => {
  assert.equal(petHeight(null), 128);
  assert.equal(petHeight("broken"), 128);
  assert.equal(petHeight(-3), 96);
  assert.equal(petHeight("158"), 158);
  assert.equal(petHeight("201"), 200);
  assert.deepEqual(frameFor(128), { width: 208, height: 181 });
});

test("the exported face blends in a quarter second, with independent lids and random blinks", async () => {
  const bytes = readFileSync("generated/characters/mochi/model.glb");
  const pet = await readModel(
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length),
  );
  const rig = faceRig(pet.root, () => 0.5);
  const mesh = pet.root.getObjectByName("Mochi_face_soft");
  const weight = (name) =>
    mesh.morphTargetInfluences[mesh.morphTargetDictionary[name]];
  const head = pet.root.getObjectByName("Head");
  const before = head.quaternion.clone();
  const frame = (mood, dt) => {
    rig.apply(mood, dt);
    for (const v of mesh.morphTargetInfluences) assert.ok(v >= 0 && v <= 1);
    rig.restore();
    assert.deepEqual(head.quaternion.toArray(), before.toArray());
  };
  frame("Happy", 0.125);
  assert.equal(weight("eyes_happy"), 0.5);
  frame("Happy", 0.125);
  assert.equal(weight("eyes_happy"), 1);
  frame("Sad", 0.125);
  assert.equal(weight("mouth_smile"), 0.5);
  assert.equal(weight("mouth_frown"), 0.5);
  frame("Neutral", 0.25);
  const left = pet.root.getObjectByName("Eyelid_L");
  left.scale.y = 0.044;
  frame("Neutral", 0.01);
  assert.ok(weight("blink_left") > 0.99);
  assert.equal(weight("blink_right"), 0);
  left.scale.y = 1;
  let closed = false;
  for (let i = 0; i < 140; i++) {
    frame("Neutral", 1 / 30);
    if (weight("blink_left") > 0.9) closed = true;
  }
  assert.ok(closed);
  for (const name of moods) {
    frame(name, 0.25);
    assert.ok(
      mesh.morphTargetInfluences.some((x) => x > 0.25),
      name,
    );
  }
  frame("Sleepy", 0.25);
  assert.equal(weight("blink_left"), 0.5);
  frame("Sleepy", 0.83);
  assert.ok(weight("mouth_open") > 0.95);
  assert.equal(moodFor("idle", 1, "pout"), "Pouting");
  assert.equal(moodFor("idle", 2.5, "dance"), "Proud");
  assert.equal(moodFor("idle", 1.1, "sneeze"), "Surprised");
  release(pet);
});

async function mockDesktop(t) {
  const { mockWindows, mockIPC, clearMocks } =
    await import("@tauri-apps/api/mocks");
  const { context } = await import("./src/presence.ts");
  t.mock.timers.enable({ apis: ["setTimeout"] });
  globalThis.window = Object.assign(new EventTarget(), {
    setInterval: () => 0,
    setTimeout,
  });
  globalThis.cancelAnimationFrame = () => {};
  globalThis.requestAnimationFrame = () => 1;
  t.after(() => {
    clearMocks();
    delete globalThis.window;
    delete globalThis.requestAnimationFrame;
    delete globalThis.cancelAnimationFrame;
    context.quiet = false;
    context.edge = null;
  });
  mockWindows("main");
  mockIPC((cmd) => {
    const position = { x: 0, y: 0 },
      size = { width: 1440, height: 900 };
    if (cmd.endsWith("available_monitors")) return [];
    if (cmd.endsWith("primary_monitor")) return null;
    if (cmd.endsWith("current_monitor"))
      return { position, size, scaleFactor: 1, workArea: { position, size } };
    if (cmd.endsWith("outer_position")) return position;
    if (cmd.endsWith("outer_size")) return { width: 208, height: 181 };
  });
}

test("Play hands off each moment, shake, sleep and focus to the desktop once", async (t) => {
  const { roam } = await import("./src/roam.ts");
  const { audition, context } = await import("./src/presence.ts");
  const { signatures } = await import("./src/living.ts");
  const { duration } = await import("./art/motion.mjs");
  await mockDesktop(t);
  // The shake escalation window is shared across desktop sessions.
  t.mock.method(Date, "now", () => 1000);
  context.edge = [260, 355, 990, 740];
  const calls = [];
  const stage = {
    clipDuration: (id) => duration[id] ?? 0,
    clip: (id) => calls.push(id),
    play: (id) => calls.push(id),
    look() {},
    faceFront() {},
  };
  const canvas = Object.assign(new EventTarget(), { dataset: {}, style: {} });
  const first = { shake: "flail", wake: "sleep", focus: "sit" };
  for (const id of [...signatures, ...Object.keys(first)]) {
    const ctl = new AbortController();
    try {
      audition.next = id;
      await roam(canvas, stage, 68, "mochi", ctl.signal, () => {});
      assert.equal(audition.next, "");
      t.mock.timers.tick(360);
      assert.deepEqual(calls.splice(0), [first[id] ?? id], id);
      assert.equal(context.focus, id === "focus");
    } finally {
      ctl.abort();
    }
  }
});

test("reopening Play cycles through all seven desktop bubbles and Done clears each one", async (t) => {
  const { roam } = await import("./src/roam.ts");
  const { audition } = await import("./src/presence.ts");
  const { reminders } = await import("./src/living.ts");
  await mockDesktop(t);
  const stage = { faceFront() {} };
  const notices = [];
  for (const line of [...reminders, reminders[0]]) {
    const ctl = new AbortController();
    try {
      audition.next = "reminder";
      await roam(
        new EventTarget(),
        stage,
        68,
        "mochi",
        ctl.signal,
        () => {},
        undefined,
        (text) => notices.push(text),
      );
      t.mock.timers.tick(360);
      assert.equal(notices.at(-1), line);
      window.dispatchEvent(
        new CustomEvent("mochi-control", { detail: "done" }),
      );
      assert.equal(notices.at(-1), "");
    } finally {
      ctl.abort();
    }
  }
});

test("a captured drag shakes, wobbles on landing, escalates, and resets after a gentle stroke", async (t) => {
  const { roam } = await import("./src/roam.ts");
  const { context } = await import("./src/presence.ts");
  const ctl = new AbortController(),
    calls = [];
  let now = 60000;
  t.after(() => ctl.abort());
  await mockDesktop(t);
  t.mock.method(performance, "now", () => now);
  t.mock.method(Date, "now", () => now);
  globalThis.requestAnimationFrame = (f) => {
    f(now + 16);
    return 1;
  };
  const stage = {
    carry() {},
    land() {
      calls.push("land");
    },
    clip: (id, mood) => calls.push([id, mood]),
    faceFront() {},
    perform: (id) => calls.push(id),
    clipDuration: () => 2.4,
  };
  const canvas = Object.assign(new EventTarget(), {
    clientWidth: 208,
    clientHeight: 181,
    hasPointerCapture: () => true,
  });
  await roam(canvas, stage, 68, "mochi", ctl.signal, () => {});
  function emit(type, x, buttons = 1) {
    now += 72;
    canvas.dispatchEvent(
      Object.assign(new Event(type), {
        button: 0,
        buttons,
        screenX: x,
        screenY: 500,
        offsetX: 107,
        offsetY: 66,
        movementX: 15,
        movementY: 0,
      }),
    );
  }
  function drag(xs) {
    calls.length = 0;
    emit("pointerdown", 500);
    xs.forEach((x) => emit("pointermove", x));
    emit("pointerup", xs.at(-1), 0);
    emit("lostpointercapture", 0, 0);
  }
  function finish() {
    now += 2300;
    t.mock.timers.tick(2300);
  }
  const rapid = [552, 445, 556, 449];
  drag([520, 555, 600, 635, 600]);
  assert.deepEqual(calls, ["land"]);
  for (let i = 0; i < 3; i++) {
    drag(rapid);
    assert.deepEqual(calls, [
      ["flail", i === 0 ? "Giggling" : "Amazed"],
      "land",
      ["wobble", "Dizzy"],
    ]);
    finish();
    assert.deepEqual(calls.at(-1), i === 2 ? ["sulky", "Sulky"] : "pout");
  }
  for (let i = 0; i < 12; i++) emit("pointermove", 500, 0);
  assert.equal(calls.at(-1), "cuddle");
  drag(rapid);
  assert.deepEqual(calls[0], ["flail", "Giggling"]);
  context.quiet = true;
  window.dispatchEvent(new Event("mochi-presence"));
  finish();
  drag(rapid);
  assert.deepEqual(calls, ["land"]);
});

test("movie, game, study and call events use the live desktop controller and restore without a return bubble", async (t) => {
  const { roam } = await import("./src/roam.ts");
  const { awareness, emptySignals } = await import("./src/awareness.ts");
  const { context, notify } = await import("./src/presence.ts");
  const ctl = new AbortController();
  t.after(() => {
    ctl.abort();
    awareness.enabled = false;
    context.call = context.away = false;
  });
  await mockDesktop(t);
  awareness.enabled = true;
  let now = 5000;
  t.mock.method(Date, "now", () => now);
  const actions = [],
    views = [],
    bubbles = [];
  const stage = {
    faceFront() {},
    clipDuration: () => 4,
    clip: (id) => actions.push(id),
    visible: (value) => views.push(value),
    walk(_d, _v, _n, _move, finish) {
      finish();
    },
  };
  window.addEventListener("preview-scene", (e) =>
    bubbles.push(e.detail?.text ?? ""),
  );
  await roam(new EventTarget(), stage, 68, "mochi", ctl.signal, () => {});
  function sample(key, entered = true, low = false) {
    context.call = key === "calls";
    notify();
    window.dispatchEvent(
      new CustomEvent("mochi-sample", {
        detail: {
          ...emptySignals,
          entered,
          low,
          current: key,
          background: ["games", "movies", "calls"].includes(key) ? key : null,
        },
      }),
    );
  }
  sample("movies");
  assert.deepEqual(actions, ["wave"]);
  assert.match(bubbles.at(-1), /Movie time/);
  t.mock.timers.tick(4999);
  sample("movies", false);
  assert.equal(context.away, false);
  t.mock.timers.tick(1);
  assert.equal(context.away, true);
  assert.equal(bubbles.at(-1), "");
  sample(null, false);
  assert.deepEqual(views, [false, true]);
  const count = bubbles.length;
  sample("calls");
  assert.equal(context.away, true);
  sample(null, false);
  assert.equal(context.away, false);
  assert.equal(bubbles.length, count);
  sample("study");
  t.mock.timers.tick(5000);
  assert.equal(actions.at(-1), "study");
  now += 20000;
  sample("study", false, true);
  assert.match(bubbles.at(-1), /Charger!/);
  t.mock.timers.tick(5000);
  assert.equal(bubbles.at(-1), "");
  assert.deepEqual(actions, ["wave", "study"]);
  sample("games");
  assert.equal(bubbles.at(-1), "Good luck!");
  context.quiet = true;
  sample("games", false);
  assert.equal(bubbles.at(-1), "");
  assert.equal(context.away, true);
  context.quiet = false;
  sample(null, false);
  assert.equal(context.away, false);
});

test("an hour on the desktop schedules real actions, a signature and two break bubbles without opening Play", async (t) => {
  const { roam } = await import("./src/roam.ts");
  const { context, notify } = await import("./src/presence.ts");
  const { signatures, reminders } = await import("./src/living.ts");
  const { duration } = await import("./art/motion.mjs");
  const ctl = new AbortController();
  t.after(() => ctl.abort());
  await mockDesktop(t);
  let now = 0;
  t.mock.method(Date, "now", () => now);
  t.mock.method(performance, "now", () => now);
  let heartbeat;
  window.setInterval = (callback, ms) => {
    if (ms === 500) heartbeat = callback;
    return 0;
  };
  const actions = [],
    bubbles = [];
  const record = (id) => actions.push({ id, now });
  const stage = {
    faceFront() {},
    look() {},
    clipDuration: (id) => duration[id] ?? 0,
    clip: record,
    play: record,
    perform: record,
    hasTail: () => true,
    previewExpression() {},
    walk(_direction, _speed, range, move, done) {
      record("walk");
      move(range);
      done();
    },
  };
  // Like Windows startup, the first work-context poll has not yet returned.
  context.quiet = true;
  await roam(
    new EventTarget(),
    stage,
    68,
    "mochi",
    ctl.signal,
    () => {},
    undefined,
    (line) => bubbles.push({ line, now }),
  );
  function run(ms) {
    for (const end = now + ms; now < end;) {
      now += 500;
      t.mock.timers.tick(500);
      heartbeat();
    }
  }
  run(25000);
  assert.equal(actions.length, 0);
  context.quiet = false;
  notify();
  run(62 * minute);
  assert.ok(actions.length > 150);
  assert.ok(actions[0].now <= 45000);
  assert.ok(actions.some(({ id }) => signatures.includes(id)));
  assert.equal(bubbles.length, 4);
  for (const i of [0, 2]) {
    assert.ok(reminders.includes(bubbles[i].line));
    assert.equal(bubbles[i + 1].line, "");
    assert.equal(bubbles[i + 1].now - bubbles[i].now, 10000);
  }
  assert.notEqual(bubbles[0].line, bubbles[2].line);
  assert.ok(actions.at(-1).now > bubbles.at(-1).now);
});
