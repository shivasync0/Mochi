import { test } from "node:test";
import assert from "node:assert/strict";
import {
  agenda,
  actionEnabled,
  intervalMs,
  breakClock,
  minute,
  complaints,
  temper,
  shakeDetector,
  signatures,
  big,
  reminders,
  options,
} from "./src/living.ts";
import { context, settings, sound, silence } from "./src/presence.ts";
import { readFileSync } from "node:fs";
import {
  timeline,
  permissions,
  lines,
  keys,
  options as contextOptions,
  emptySignals,
} from "./src/awareness.ts";

test("foreground inspection is opt in and independent of time and battery", () => {
  const config = contextOptions();
  assert.deepEqual(permissions(config), { apps: false, power: false });
  const signal = { ...emptySignals, current: "editors", entered: true };
  const run = timeline();
  assert.equal(run.sample(config, signal, 0, 12, false), undefined);
  config.enabled = true;
  for (const key of keys) config.categories[key] = false;
  config.categories.night = true;
  assert.deepEqual(permissions(config), { apps: false, power: false });
  config.categories.battery = true;
  assert.deepEqual(permissions(config), { apps: false, power: true });
  assert.equal(run.sample(config, signal, 100, 12, false), undefined);
  config.categories.github = true;
  assert.deepEqual(permissions(config), { apps: true, power: true });
  assert.equal(run.sample(config, signal, 200, 12, false), undefined);
});

test("once per entry, ten minutes per category, line rotation and previews independent of real events", () => {
  const config = contextOptions({ enabled: true });
  const run = timeline();
  const sample = (current, time, entered = true, blocked = false) =>
    run.sample(
      config,
      { ...emptySignals, current, entered },
      time,
      11,
      blocked,
    );
  assert.equal(
    run.response(config, "github", true).text,
    "Push it! I believe in you.",
  );
  assert.equal(sample("github", 0).text, "Push it! I believe in you.");
  assert.equal(sample("github", 599999), undefined);
  assert.equal(sample("github", 600000, false), undefined);
  assert.match(sample("github", 600000).text, /final-final-2/);
  assert.equal(sample("youtube", 600001, true, true), undefined);
  assert.equal(sample("youtube", 601000, false), undefined);
  config.lines.stack = "one\n\n two ";
  assert.equal(sample("stack", 602000).text, "one");
  assert.equal(sample("stack", 1202000).text, "two");
  config.lines.stack = " ";
  assert.equal(
    lines(config, "stack")[0],
    "Ah, the ancient library of answers.",
  );
  assert.equal(lines(config, "calls").length, 0);
});

test("low battery and late night wait for quiet periods to end and do not loop", () => {
  const run = timeline(),
    config = contextOptions({ enabled: true });
  const low = { ...emptySignals, low: true };
  assert.equal(run.sample(config, low, 0, 23, true), undefined);
  assert.equal(run.sample(config, low, 1, 23, false).key, "battery");
  assert.equal(run.sample(config, low, 2, 23, false).key, "night");
  assert.equal(run.sample(config, low, 700000, 1, false), undefined);
  assert.equal(run.sample(config, emptySignals, 700001, 12, false), undefined);
  assert.equal(run.sample(config, low, 700002, 12, false).key, "battery");
  for (const key of ["calls", "games", "movies"]) {
    const event = run.sample(
      config,
      { ...emptySignals, background: key, current: key, entered: true },
      800000,
      10,
      true,
    );
    assert.equal(event.text, "");
  }
});

test("8–20 second activity bands and a four-action history, with more fun at breaks", () => {
  let seed = 76;
  const draw = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const level of [0, 1, 2]) {
    for (const rand of [0, 0.25, 0.95, 1])
      assert.ok(
        intervalMs(level, () => rand) >= 8000 &&
          intervalMs(level, () => rand) <= 20000,
      );
    const counts = [];
    for (const pause of [false, true]) {
      let special = 0;
      const queue = agenda(draw),
        last = [];
      for (let i = 0; i < 500; i++) {
        const x = queue.choose(level, pause, () => true);
        if (big.includes(x)) special++;
        assert.ok(!last.includes(x), x);
        last.push(x);
        if (last.length > 4) last.shift();
      }
      counts.push(special);
    }
    assert.ok(counts[1] > counts[0]);
  }
  assert.deepEqual(options(), {
    activity: 1,
    interval: 30,
    remindersEnabled: true,
    bigAnimations: true,
    volume: 32,
    muted: true,
    sharing: false,
  });
});
test("switches preserve old reminder opt-outs and keep quiet actions available", () => {
  const migrated = options({ interval: 0 });
  assert.equal(migrated.remindersEnabled, false);
  assert.equal(migrated.interval, 30);
  const quiet = options({
    interval: 45,
    bigAnimations: false,
    remindersEnabled: false,
  });
  for (const id of [...big, ...signatures, "jump", "shake", "reminder"])
    assert.equal(actionEnabled(id, quiet), false, id);
  for (const id of ["walk", "sniff", "sleep", "sit", "focus", "happy"])
    assert.equal(actionEnabled(id, quiet), true, id);
  const restored = options({ ...quiet, remindersEnabled: true });
  assert.equal(restored.interval, 45);
  assert.equal(actionEnabled("reminder", restored), true);
  assert.equal(actionEnabled("shake", restored), false);
});
test("rare performances respect eligibility and never immediately repeat", () => {
  const q = agenda(() => 0);
  q.advance(24 * minute);
  assert.ok(!signatures.includes(q.choose(2, true, () => true)));
  q.advance(6 * minute);
  assert.ok(
    !signatures.includes(q.choose(2, true, (id) => !signatures.includes(id))),
  );
  const first = q.choose(2, false, () => true);
  assert.ok(signatures.includes(first));
  q.advance(30 * minute);
  const second = q.choose(2, true, () => true);
  assert.ok(signatures.includes(second));
  assert.notEqual(first, second);
});
test("break clock counts active time, holds due reminders, snoozes, rotates and expires in ten seconds", () => {
  const clock = breakClock();
  let now = 0;
  function tick(idle = 0, hold = false, minutes = 30) {
    return clock.tick(now, idle, minutes, hold);
  }
  function advance(seconds, idle = 0, hold = false) {
    let message;
    for (let i = 0; i < seconds; i++) {
      now += 1000;
      message = tick(idle, hold);
    }
    return message;
  }
  tick();
  assert.equal(advance(1799), null);
  assert.equal(advance(120, 61000), null);
  assert.equal(advance(3, 0, true), null);
  assert.equal(tick(), reminders[0]);
  assert.equal(advance(9), reminders[0]);
  assert.equal(advance(1), null);
  for (const message of reminders.slice(1)) {
    clock.answer(true);
    assert.equal(advance(299), null);
    assert.equal(advance(1), message);
  }
  clock.answer();
  assert.equal(advance(1799), null);
  tick(5 * minute);
  assert.equal(advance(10), null);
  assert.equal(tick(0, false, 0), null);
  now += 30 * minute;
  assert.equal(tick(), null);
});
test("previews and timed reminders share a rotation across restarts without losing active minutes", () => {
  let saved;
  const clock = breakClock(-1, (index) => (saved = index));
  for (let second = 0; second < 600; second++)
    assert.equal(clock.tick(second * 1000, 0, 10, false), null);
  assert.equal(clock.nextLine(), reminders[0]);
  assert.equal(clock.tick(600000, 0, 10, false), reminders[1]);
  assert.equal(saved, 1);
  const reopened = breakClock(saved);
  for (const line of [...reminders.slice(2), reminders[0]])
    assert.equal(reopened.nextLine(), line);
  assert.equal(breakClock(NaN).nextLine(), reminders[0]);
});

test("ordinary drags, jitter and a single correction do not trigger a shake", () => {
  const sensor = shakeDetector();
  function trace(positions, dt = 80, vertical = false) {
    sensor.reset(0, 0, 0);
    return positions.some((p, i) =>
      sensor.move(vertical ? 0 : p, vertical ? p : 0, (i + 1) * dt),
    );
  }
  const series = [50, -40, 52, -46];
  assert.equal(trace([35, 70, 105, 140, 200, 120]), false);
  assert.equal(trace([2, -3, 4, -8, 4, -19]), false);
  assert.equal(trace(series, 460), false);
  assert.equal(trace(series, 200), false);
  assert.ok(trace(series));
  const vertical = shakeDetector();
  vertical.reset(0, 0, 0);
  assert.ok(series.some((p, i) => vertical.move(0, p, 80 * (i + 1))));
});
test("shake responses escalate and petting restores trust", () => {
  const a = temper(() => 0.42);
  assert.equal(a.shake(0).level, 1);
  assert.equal(a.shake(100).level, 2);
  const firstSeven = new Set();
  let previous = "";
  for (let i = 0; i < 50; i++) {
    const { level, line } = a.shake(200 * i + 200);
    assert.equal(level, 3);
    assert.ok(complaints.includes(line));
    assert.notEqual(previous, line);
    if (i < 7) firstSeven.add(line);
    previous = line;
  }
  assert.equal(firstSeven.size, 7);
  a.forgive();
  assert.equal(a.shake(11000).level, 1);
});
test("desktop sound gate applies volume, mute, quiet states and cooldown", (t) => {
  let n = 0,
    paused = 0,
    now = 0;
  t.mock.method(performance, "now", () => now);
  globalThis.Audio = class {
    play() {
      n++;
      assert.equal(this.volume, 0.26);
      return Promise.resolve();
    }
    pause() {
      paused++;
    }
  };
  t.after(() => {
    silence();
    delete globalThis.Audio;
    Object.assign(settings, options());
    context.focus = context.quiet = false;
  });
  settings.volume = 26;
  sound("pet");
  assert.equal(n, 0);
  settings.muted = false;
  sound("boing");
  now = 4999;
  sound("pet");
  assert.equal(n, 1);
  now = 5000;
  sound("jingle");
  assert.equal(n, 2);
  assert.equal(paused, 1);
  now = 10000;
  context.quiet = true;
  sound("squeak");
  context.quiet = false;
  settings.sharing = true;
  sound("pet");
  settings.sharing = false;
  context.focus = true;
  sound("pet");
  assert.equal(n, 2);
});
test("all new actions contain genuine rig tracks; missing models cannot select them", async () => {
  const bytes = readFileSync("../shared/characters/mochi/model.glb");
  const asset = JSON.parse(
    bytes.toString("utf8", 20, 20 + bytes.readUInt32LE(12)),
  );
  const { lengths } = await import("./art/encore.mjs");
  for (const name of Object.keys(lengths)) {
    const clip = asset.animations.find((a) => a.name === name);
    assert.ok(clip && clip.channels.length > 2, name);
    const joint =
      name === "perch"
        ? "LowerLeg"
        : name === "wobble"
          ? "Eye_"
          : name === "tail_hug"
            ? "Tail_"
            : name === "flail"
              ? "UpperArm"
              : "Hips";
    assert.ok(
      clip.channels.some((c) =>
        asset.nodes[c.target.node].name.startsWith(joint),
      ),
      name,
    );
  }
  const { available } = await import("./src/acts.ts");
  for (const id of signatures)
    assert.equal(available({ clipDuration: () => 0 }, id), false);
});

test("interrupted scenes release props and resume at the same clip time", async (t) => {
  const { acts } = await import("./src/acts.ts");
  let now = 0;
  t.mock.method(performance, "now", () => now);
  globalThis.window = { setTimeout };
  globalThis.cancelAnimationFrame = () => {};
  t.after(() => {
    delete globalThis.window;
    delete globalThis.cancelAnimationFrame;
    context.focus = false;
  });
  const seen = [];
  const stage = {
    clipDuration: () => 7.2,
    clip: (...args) => seen.push(args),
    faceFront() {},
    previewExpression() {},
  };
  const scene = acts(
    stage,
    () => ({ height: 181, dpi: 1 }),
    () => {},
    new AbortController().signal,
  );

  assert.equal(scene.start("pillow_fort"), true);
  now = 3440;
  scene.pause();
  context.focus = true;
  assert.equal(scene.scene, false);
  assert.equal(scene.start("chai_stall"), false);
  now += 25 * minute;
  context.focus = false;
  assert.ok(scene.resume(() => true));
  assert.equal(seen[1][0], "pillow_fort");
  assert.equal(seen[1][2], 3.44);
  assert.equal(scene.scene, true);
  scene.stop();
  assert.equal(scene.scene, false);
});

test("a perch must fit the chosen work area and floating window", async () => {
  const { edgePosition } = await import("./src/acts.ts");
  const p = {
    left: -2000,
    right: -312,
    top: 0,
    floor: 904,
    height: 270,
    width: 312,
  };
  context.edge = [-1930, 510, -1150];
  const target = edgePosition(p);
  assert.ok(target.x >= -1930 && target.x + p.width <= -1150);
  assert.ok(Math.abs(target.y + 270 * 0.77 - 510) < 0.001);
  context.edge = [350, 410, 1110];
  assert.equal(edgePosition(p), undefined);
  context.edge = [-1800, 4, -400];
  assert.equal(edgePosition(p), undefined);
  context.edge = null;
});

import { journal } from "./src/progress.ts";

test("level, leftover XP and local calendar streak survive restarts and pet switches", () => {
  const records = new Map();
  const source = () => ({
    getItem: (k) => records.get(k),
    setItem: (k, v) => records.set(k, v),
  });
  const a = journal(source);
  const day = (d, h = 18) => new Date(2026, 11, d, h);
  for (let i = 0; i < 3; i++) {
    const p = a.finish("mochi", day(31));
    assert.equal(p.streak, 1);
    assert.equal(p.leveled, false);
  }
  const b = journal(source);
  assert.equal(b.read("mochi", day(32)).xp, 90);
  assert.equal(b.finish("byte", day(32, 0)).streak, 2);
  assert.deepEqual(b.finish("mochi", day(32)), {
    level: 2,
    xp: 20,
    threshold: 100,
    streak: 2,
    leveled: true,
    saved: true,
  });
  assert.equal(b.read("byte", day(33)).xp, 30);
  assert.equal(b.read("byte", day(34)).streak, 0);
  assert.equal(b.finish("pip", day(34)).streak, 1);
  assert.equal(b.finish("pip", day(33)).streak, 1);
});

test("bad or unavailable storage leaves focus rewards usable in memory", () => {
  const app = journal(() => ({
    getItem: () => "{",
    setItem: () => {
      throw Error("storage unavailable");
    },
  }));
  assert.equal(app.finish("mochi").saved, false);
  assert.equal(app.read("mochi").xp, 30);
});

test("overlay keeps complaints legible through the first part of a wobble and clears on interruption", async (t) => {
  const { acts } = await import("./src/acts.ts");
  globalThis.window = { setTimeout };
  globalThis.cancelAnimationFrame = () => {};
  t.after(() => {
    delete globalThis.window;
    delete globalThis.cancelAnimationFrame;
  });
  let seen;
  const scene = acts(
    {
      clipDuration: () => 2.4,
      clip: (id, mood) => (seen = [id, mood]),
      faceFront() {},
    },
    () => ({ height: 181, dpi: 1 }),
    () => {},
    new AbortController().signal,
  );
  scene.show("shake", complaints[1], 2);
  assert.ok(scene.start("Dizzy", 0, true));
  assert.deepEqual(seen, ["wobble", "Dizzy"]);
  assert.ok(scene.scene);
  scene.clearScene();
  assert.equal(scene.active, "Dizzy");
  assert.equal(scene.scene, false);
  scene.pause();
  assert.equal(scene.active, "");
});

test("all packaged cues are one to two seconds long", () => {
  for (const cue of ["squeak", "boing", "jingle"]) {
    const wav = readFileSync("public/effects/" + cue + ".wav");
    assert.equal(wav.toString("ascii", 8, 12), "WAVE");
    const seconds =
      wav.readUInt32LE(wav.indexOf("data") + 4) / wav.readUInt32LE(28);
    assert.ok(seconds >= 1 && seconds <= 2, cue);
  }
});

test("signature geometry is finite, distinct, disposable and never substituted for a missing prop", async () => {
  const T = await import("three");
  const { propsFor } = await import("./src/meshes.ts");
  const { stories } = await import("./src/beats.ts");
  const { disposeTree } = await import("./generated/pets/loader.ts");
  for (const [id, length] of Object.entries(stories)) {
    const tree = new T.Group(),
      paint = propsFor(id, tree);
    if (id === "window_hide_seek") {
      assert.equal(paint, undefined);
      continue;
    }
    assert.ok(paint, id);
    const meshes = [];
    tree.traverse((m) => {
      if (m.isMesh) meshes.push(m);
    });
    assert.ok(meshes.length > 3, id);
    let disposed = 0;
    for (const m of meshes) {
      assert.ok(
        m.geometry.attributes.position.array.every(Number.isFinite),
        id,
      );
      m.geometry.addEventListener("dispose", () => disposed++);
    }
    for (let t = 0; t < length; t += 0.11) {
      paint(t);
      tree.updateMatrixWorld();
      for (const m of meshes)
        assert.ok(m.matrixWorld.elements.every(Number.isFinite), id);
    }
    disposeTree(tree);
    assert.equal(disposed, meshes.length);
  }
  assert.equal(propsFor("missing", new T.Group()), undefined);
});

test("flight lands on the opposite side at every size and keeps kite headroom", async () => {
  const { crossScreen } = await import("./src/flight.ts");
  for (const scale of [1, 1.5, 2])
    for (const height of [96, 128, 200])
      for (const kite of [true, false]) {
        const p = {
          top: -950,
          left: -2050,
          right: -470,
          x: -1910,
          floor: -315,
          y: -315,
          width: Math.ceil(height * 1.62) * scale,
          height: Math.ceil(height * 1.41) * scale,
          dpi: scale,
        };
        for (const direction of [1, -1]) {
          if (direction < 0) p.x = -510;
          const start = crossScreen(p, 0, kite),
            end = crossScreen(p, 7.9, kite);
          assert.equal(start.x, p.x);
          assert.ok(direction * (end.x - start.x) > 1200);
          assert.equal(end.y, p.floor);
          for (let t = 0; t <= 7.91; t += 0.05) {
            const { x, y } = crossScreen(p, t, kite);
            assert.ok(x >= p.left && x <= p.right);
            assert.ok(
              y <= p.floor && y >= p.top + (kite ? 0.59 * p.height : 0),
            );
          }
        }
      }
});
test("window hide and seek follows a real edge, clips the hidden portion, and rejects short or maximized windows", async () => {
  const { hideAt } = await import("./src/flight.ts");
  const p = {
    left: 0,
    top: 0,
    right: 1250,
    floor: 824,
    x: 100,
    y: 824,
    width: 208,
    height: 181,
    dpi: 1,
  };
  const edge = [264, 398, 998, 730];
  for (const invalid of [
    null,
    [0, 0, 1920, 1080],
    [0, 388, 164, 700],
    [264, 398, 998, 440],
    [-1050, 310, -20, 820],
  ])
    assert.equal(hideAt(p, invalid, 2), undefined);
  const hidden = hideAt(p, edge, 2.18),
    first = hideAt(p, edge, 2.99),
    second = hideAt(p, edge, 5.19),
    exit = hideAt(p, edge, 7.8);
  assert.ok(hidden.cut < 0.1);
  assert.ok(second.x - first.x > 300);
  for (const f of [hidden, first, second]) {
    assert.ok(Math.abs(f.y + f.cut * p.height - edge[1]) < 0.01);
  }
  assert.deepEqual(exit, { x: p.x, y: p.floor, cut: 1 });
});

test("the desktop Play menu has distinct labels and filters by the loaded rig", async () => {
  const { rehearsal, categories, actionLabel } =
    await import("./src/library.ts");
  const { available } = await import("./src/acts.ts");
  const { duration } = await import("./art/motion.mjs");
  const mochi = {
    clipDuration: (id) => duration[id] ?? 0,
    hasTail: () => true,
  };
  const placeholder = { clipDuration: () => 0, hasTail: () => false };
  assert.equal(new Set(rehearsal.map(actionLabel)).size, rehearsal.length);
  assert.deepEqual(categories.Moments, [...signatures]);
  for (const id of [...rehearsal, "focus"]) assert.ok(available(mochi, id), id);
  for (const id of [
    ...signatures,
    ...categories.Faces,
    "shake",
    "wake",
    "dizzy",
  ])
    assert.equal(available(placeholder, id), false, id);
  for (const id of ["walk", "focus", "sleep", "dance"])
    assert.ok(available(placeholder, id), id);
});

test("all nine signature clips are eligible when supported and unavailable during work", async () => {
  const { acts } = await import("./src/acts.ts");
  const { lengths } = await import("./art/encore.mjs");
  const stage = { clipDuration: (id) => lengths[id] || 0 };
  const show = acts(
    stage,
    () => ({}),
    () => {},
    new AbortController().signal,
  );
  assert.equal(new Set(signatures).size, 9);
  for (const id of signatures) {
    assert.ok(lengths[id] > 6 && lengths[id] <= 8);
    for (const key of ["quiet", "focus", "hidden"]) {
      context[key] = true;
      try {
        assert.equal(show.start(id), false);
      } finally {
        context[key] = false;
      }
    }
  }
});
