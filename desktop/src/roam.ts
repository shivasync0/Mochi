import { bounds, destination } from "./screens.ts";
import { minute, pick, session, touch, type Activity } from "./routine.ts";
import {
  context,
  settings,
  sound,
  notify,
  sensitive,
  audition,
} from "./presence.ts";
import {
  agenda,
  breakClock,
  intervalMs,
  rests,
  shakeDetector,
  temper,
  variety,
} from "./living.ts";
import { hideAt } from "./flight.ts";
import { acts, available, moving, edgePosition } from "./acts.ts";
import { progress, reward } from "./progress.ts";

const reminderKey = "mochi.last-reminder.1";
function desktopClock() {
  let last = -1;
  try {
    last = Number(localStorage.getItem(reminderKey) ?? -1);
  } catch {}
  return breakClock(last, (index) => {
    try {
      localStorage.setItem(reminderKey, String(index));
    } catch {}
  });
}

const history = agenda(),
  sleepOrder = variety(),
  clock = desktopClock(),
  attitude = temper();
import {
  currentMonitor,
  availableMonitors,
  primaryMonitor,
  cursorPosition,
  getCurrentWindow,
} from "@tauri-apps/api/window";
import { PhysicalPosition, PhysicalSize } from "@tauri-apps/api/dpi";
import type { mountScene } from "../generated/engine/renderer";

type Player = ReturnType<typeof mountScene>;
// Window coordinates are physical pixels. The animation clock advances in CSS pixels.
export async function roam(
  canvas: HTMLCanvasElement,
  stage: Player,
  speed: number,
  petId: string,
  signal: AbortSignal,
  setTimer: (s: ReturnType<typeof session>) => void,
  prefs = { parked: false, locked: false, monitor: "" },
  prompt: (text: string) => void = () => {},
  preview?: {
    area: NonNullable<Awaited<ReturnType<typeof currentMonitor>>>;
    surface: Pick<
      ReturnType<typeof getCurrentWindow>,
      | "outerSize"
      | "outerPosition"
      | "setSize"
      | "setPosition"
      | "setAlwaysOnTop"
      | "setIgnoreCursorEvents"
    >;
    cursor: { x: number; y: number };
  },
) {
  const win = preview?.surface ?? getCurrentWindow();
  const [monitor, size, pos] = await Promise.all([
    preview?.area ?? currentMonitor(),
    win.outerSize(),
    win.outerPosition(),
  ]);
  if (!monitor || signal.aborted) return;
  let { left, top, right, floor, dpi } = bounds(
    monitor,
    size.width,
    size.height,
  );
  const logical = {
    width: canvas.clientWidth || size.width / dpi,
    height: canvas.clientHeight || size.height / dpi,
  };
  let revision = 0;
  async function relocate() {
    const id = ++revision;
    const target = destination(
      await availableMonitors(),
      prefs.monitor,
      await primaryMonitor(),
    );
    if (!target || signal.aborted || id !== revision) return;
    if (holding || pressed || falling) {
      window.setTimeout(() => {
        if (!signal.aborted && id === revision) void relocate();
      }, 300);
      return;
    }
    const width = Math.round(logical.width * target.scaleFactor),
      height = Math.round(logical.height * target.scaleFactor);
    const next = bounds(target, width, height);
    if (
      next.left === left &&
      next.right === right &&
      next.floor === floor &&
      next.dpi === dpi &&
      next.top === top
    )
      return;
    show.stop();
    if (!sleeping && !working) stage.faceFront();
    const ratio =
      right === left ? 0.5 : clamp((x - left) / (right - left), 0, 1);
    ({ left, top, right, floor, dpi } = next);
    size.width = width;
    size.height = height;
    x = left + ratio * (right - left);
    y = floor;
    await move();
    if (signal.aborted || revision !== id) return;
    await win.setSize(new PhysicalSize(width, height));
    if (!signal.aborted && revision === id) await move();
    plan();
  }
  const clamp = (v: number, min: number, max: number) =>
    Math.min(max, Math.max(min, v));
  let x = clamp(pos.x, left, right),
    y = floor,
    frame = 0,
    schedule = 0,
    writing = false,
    dirty = false;
  let holding = false,
    falling = false;
  async function move() {
    if (writing) {
      dirty = true;
      return;
    }
    writing = true;
    try {
      do {
        dirty = false;
        if (signal.aborted) break;
        await win.setPosition(
          new PhysicalPosition(Math.round(x), Math.round(y)),
        );
      } while (dirty);
    } finally {
      writing = false;
    }
  }
  let previousPause: "sniff" | "survey" | undefined;
  let lastPlay = "",
    sleeping = false,
    pressed = false;
  let lastTouch = Date.now();
  const position = () => ({
    x,
    y,
    left,
    right,
    floor,
    top,
    dpi,
    width: size.width,
    height: size.height,
  });
  const show = acts(
    stage,
    position,
    (nx, ny) => {
      x = nx;
      y = ny;
      void move();
    },
    signal,
    (fraction) => {
      if (fraction >= 1) {
        delete canvas.dataset.reveal;
        canvas.style.clipPath = "";
      } else {
        canvas.dataset.reveal = String(fraction);
        canvas.style.clipPath = "inset(0 0 " + (100 - 100 * fraction) + "% 0)";
      }
    },
  );
  const detector = shakeDetector();
  let shaken = 0,
    bubbleUntil = 0,
    notice = "",
    lastTick = Date.now(),
    testUntil = 0;
  const setNotice = (value: string) => {
    if (value === notice) return;
    notice = value;
    if (value) show.show("reminder", value);
    else if (show.scene) show.stop();
    prompt(value);
  };
  let cursorX = x,
    hoverUntil = 0;
  let start: number | null = null,
    working = false,
    dozeAt = 0;
  const touches = touch();
  let next = 0;
  const blocked = () =>
    working ||
    holding ||
    falling ||
    pressed ||
    signal.aborted ||
    sensitive() ||
    !!notice;
  const allowed = (id: string) =>
    available(stage, id) &&
    !(prefs.parked && moving.has(id)) &&
    (id !== "window_hide_seek" || !!hideAt(position(), context.edge, 0)) &&
    (id !== "perch" || !!edgePosition(position()));
  function plan(delay = intervalMs(settings.activity)) {
    clearTimeout(schedule);
    if (blocked() || sleeping) return;
    schedule = window.setTimeout(() => {
      if (blocked()) return;
      if (
        start === null &&
        context.idle_ms >= 5 * minute &&
        Date.now() - lastTouch > 5 * minute
      ) {
        nap();
        return;
      }
      if (show.resume(allowed)) {
        plan();
        return;
      }
      const choice = history.choose(settings.activity, start !== null, allowed);
      if (!choice) {
        plan();
        return;
      }
      next = Date.now() + intervalMs(settings.activity);
      perform(choice);
    }, delay);
  }
  function later() {
    const delay = next
      ? Math.max(600, next - Date.now())
      : intervalMs(settings.activity);
    next = 0;
    plan(delay);
  }
  function perform(id: string) {
    if (blocked()) return;
    if (id === "focus") {
      toggleTimer();
      return;
    }
    if (id === "wake") {
      nap("sleep");
      show.after(stage.clipDuration("sleep") * 1000 + 600, () => {
        if (sleeping) wake();
      });
      return;
    }
    if (id === "reminder") {
      clearTimeout(schedule);
      testUntil = Date.now() + 10000;
      setNotice(clock.nextLine());
      sound("squeak");
      return;
    }
    if (id === "shake") {
      shake();
      show.after(1180, () => {
        stage.land(200);
        recover();
      });
      return;
    }
    if (rests.includes(id)) {
      nap(id);
      return;
    }
    if (
      ["walk", "chase", "peek", "sniff", "survey", "dizzy", "sneeze"].includes(
        id,
      )
    ) {
      run(id as Activity);
      return;
    }
    if (id === "dance") stage.perform("dance", 1, () => sound("jingle"));
    else if (!show.start(id) && (id === "perch" || id === "window_hide_seek")) {
      show.show("info", "I need a floating window with space above it.");
      show.after(3700, () => show.stop());
    }
    later();
  }
  function nap(id?: string) {
    clearTimeout(schedule);
    show.stop();
    sleeping = true;
    stage.faceFront();
    const choice = id ?? sleepOrder.pick(rests.filter(allowed)) ?? "sleep";
    if (choice === "sleep") stage.play("sleep");
    else stage.clip(choice, "Sleepy");
  }
  function wake() {
    sleeping = false;
    lastTouch = Date.now();
    stage.faceFront();
    plan();
  }
  function run(activity: Activity, retry = true) {
    if (blocked() || sleeping) return;
    clearTimeout(schedule);
    if (prefs.parked && ["walk", "chase", "peek", "dizzy"].includes(activity)) {
      plan();
      return;
    }

    const mid = (left + right) / 2;
    if (activity === "walk" || activity === "chase" || activity === "peek") {
      // Pursue the latest horizontal cursor position, with a small overshoot.
      // Stay on the taskbar even if the pointer is in an editor above it.
      const toward = Math.sign(cursorX - x - size.width / 2) || 1;
      let goal =
        activity === "peek"
          ? x < mid
            ? left
            : right
          : activity === "chase"
            ? cursorX - size.width / 2 + toward * 48 * dpi
            : x + (x < mid ? 1 : -1) * (130 + Math.random() * 160) * dpi;
      goal = clamp(goal, left, right);
      const direction = Math.sign(goal - x) || (x < mid ? -1 : 1);
      const distance = Math.abs(goal - x) / dpi;
      const finish = () => {
        if (activity === "peek") stage.perform("peek", goal === left ? -1 : 1);
        if (activity === "chase") {
          const target = clamp(cursorX - size.width / 2, left, right);
          if (retry && Math.abs(x - target) > 120 * dpi) {
            run("chase", false);
            return;
          }
          stage.perform("tumble", direction);
        }
        later();
      };
      if (distance < 1) {
        finish();
        return;
      }
      const pause =
        activity === "walk" && distance >= 145 && Math.random() < 0.45
          ? previousPause === "sniff"
            ? "survey"
            : "sniff"
          : undefined;
      if (pause) previousPause = pause;
      stage.walk(
        direction,
        speed * (activity === "chase" ? 2.12 : 1),
        distance,
        (dx) => {
          x = clamp(x + dx * dpi, left, right);
          void move();
        },
        finish,
        pause,
      );
    } else {
      stage.faceFront();
      stage.perform(activity, Math.random() < 0.5 ? -1 : 1);
      later();
    }
  }
  async function quiet(on: boolean) {
    // Restore both properties on cancellation, even if one native call fails.
    const results = await Promise.allSettled([
      win.setIgnoreCursorEvents(on || (!signal.aborted && prefs.locked)),
      win.setAlwaysOnTop(!on),
    ]);
    if (
      on &&
      (signal.aborted ||
        !working ||
        results.some((r) => r.status === "rejected"))
    ) {
      if (working && !signal.aborted) {
        console.error("Could not enable focus mode", results);
        cancelSession();
      } else await quiet(false);
    }
  }
  function cancelSession() {
    start = null;
    working = context.focus = false;
    setTimer(null);
    void quiet(false);
    wake();
  }
  function timerTick() {
    if (start === null) return;
    const now = Date.now();
    const state = session(start, now);
    // The timer also ticks when hidden. Only the first transition earns XP.
    if (working && !state?.working) {
      const result = progress.finish(petId, new Date(start + 25 * minute));
      working = context.focus = false;
      if (state && !sensitive()) {
        const line = result.leveled
          ? "Level " + result.level + "!  +" + reward + " XP"
          : "+" + reward + " XP · " + result.streak + "-day streak";
        show.show("reward", line);
        show.after(4400, () => show.stop());
      }
      if (state) {
        void quiet(false);
        if (!sensitive()) {
          stage.perform("dance", 1, () => sound("finish"));
          history.remember("dance");
        }
        lastTouch = now;
        plan();
      }
    }
    if (!state) {
      cancelSession();
      return;
    }
    setTimer(state);
    if (working && now >= dozeAt) {
      stage.perform("doze");
      dozeAt = Infinity;
    }
  }
  function toggleTimer() {
    if (start !== null) {
      cancelSession();
      return;
    }
    if (working || pressed || holding || falling || signal.aborted) return;
    setNotice("");
    show.pause();
    context.focus = true;
    notify();
    start = Date.now();
    working = true;
    sleeping = false;
    clearTimeout(schedule);
    dozeAt = start + (14 + Math.random() * 7) * minute;
    stage.faceFront();
    stage.look(0, 0.2);
    stage.play("sit");
    void quiet(true);
    sound("start");
    timerTick();
  }
  window.addEventListener(
    "mochi-control",
    (e) => {
      const id = (e as CustomEvent<string>).detail;
      if (preview && id.startsWith("try-") && !blocked()) {
        const action = id.slice(4);
        if (available(stage, action)) {
          clearTimeout(schedule);
          next = 0;
          show.stop();
          sleeping = false;
          stage.faceFront();
          perform(action);
        }
        return;
      }
      if (id === "screens" || id.startsWith("screen-")) void relocate();
      if (id === "done" || id === "later") {
        // Trying a bubble must not erase real work time. Later is an explicit snooze.
        if (!testUntil || id === "later") clock.answer(id === "later");
        testUntil = 0;
        setNotice("");
        plan();
        return;
      }
      if (id === "focus") toggleTimer();
      if (id === "resume" && !blocked()) {
        // A bookmark is consumed only once a new session actually starts.
        if (start !== null) cancelSession();
        toggleTimer();
        if (working) e.preventDefault();
      }
      if (id === "lock") void quiet(working);
      if (id === "park" && !blocked() && !sleeping) {
        show.stop();
        stage.faceFront();
        plan();
      }
    },
    { signal },
  );
  if (prefs.locked) void quiet(false);
  let wasQuiet = sensitive(),
    activity = settings.activity,
    previousIdle = context.idle_ms;
  function adjust() {
    if (wasQuiet !== sensitive()) {
      wasQuiet = sensitive();
      if (wasQuiet) {
        clearTimeout(schedule);
        setNotice("");
        show.pause();
        shaken = 0;
        if (holding) {
          stage.faceFront();
          stage.carry(0);
        } else if (!falling && !sleeping && !working) stage.faceFront();
      } else plan();
    }
    if (activity !== settings.activity) {
      activity = settings.activity;
      if (!show.active) plan();
    }
  }
  window.addEventListener("mochi-presence", adjust, { signal });
  const tick = window.setInterval(() => {
    timerTick();
    const now = Date.now();
    // Quiet focus time can earn a surprise, but only a break may show it.
    if (!sensitive() && !sleeping)
      history.advance(Math.min(1000, Math.max(0, now - lastTick)));
    lastTick = now;
    if (
      sleeping &&
      previousIdle >= 5 * minute &&
      context.idle_ms < 1000 &&
      !sensitive()
    )
      wake();
    previousIdle = context.idle_ms;
    const hold =
      working ||
      sensitive() ||
      holding ||
      pressed ||
      falling ||
      sleeping ||
      prefs.locked ||
      !!show.active ||
      (!notice && show.scene);
    const previewing = testUntil > now;
    const line = clock.tick(
      now,
      context.idle_ms,
      settings.interval,
      hold || previewing,
    );
    if (!hold && previewing) return;
    testUntil = 0;
    const before = notice;
    setNotice(line || "");
    if (notice && !before) {
      clearTimeout(schedule);
      stage.faceFront();
      sound("squeak");
    }
    if (!notice && before) plan();
  }, 500);
  function shake() {
    if (working || sensitive()) return;
    const { line, level } = attitude.shake(Date.now());
    shaken = level;
    bubbleUntil = performance.now() + (level === 1 ? 1450 : 2250);
    stage.clip("flail", level === 1 ? "Giggling" : "Amazed");
    show.show("shake", line, level);
    sound(level === 1 ? "squeak" : "boing");
  }
  function recover() {
    const tier = shaken;
    shaken = 0;
    if (!tier || sensitive()) {
      plan();
      return;
    }
    // Releasing right after a reversal must not erase the punchline.
    const remaining = bubbleUntil - performance.now();
    if (!show.start("Dizzy", 0, remaining > 0)) {
      show.after(Math.max(0, remaining), () => show.stop());
      plan();
      return;
    }
    if (remaining > 0) show.after(remaining, show.clearScene);
    show.after(2270, () => {
      show.stop();
      if (tier >= 3 && available(stage, "Sulky")) show.start("Sulky");
      else {
        stage.perform("pout");
        show.after(3000, () => stage.faceFront());
      }
    });
    plan();
  }
  function drop() {
    if (!holding) return;
    holding = false;
    falling = true;
    let v = 0,
      last = performance.now();
    function fall(now: number) {
      const dt = Math.min(0.045, (now - last) / 1000);
      last = now;
      v += 2200 * dpi * dt;
      y = Math.min(floor, y + v * dt);
      void move();
      if (y < floor) frame = requestAnimationFrame(fall);
      else {
        falling = false;
        stage.land(v / dpi);
        recover();
      }
    }
    frame = requestAnimationFrame(fall);
  }
  let woke = false;
  canvas.addEventListener(
    "pointermove",
    (e) => {
      if (e.buttons || blocked() || sleeping || Date.now() < hoverUntil) return;
      const dx = e.offsetX / canvas.clientWidth - 0.5,
        dy = e.offsetY / canvas.clientHeight - 0.36;
      if (Math.abs(dx) > 0.28 || Math.abs(dy) > 0.26) return;
      if (
        touches.rub(performance.now(), Math.hypot(e.movementX, e.movementY))
      ) {
        attitude.forgive();
        show.stop();
        hoverUntil = Date.now() + 2600;
        lastTouch = Date.now();
        stage.faceFront();
        stage.perform("cuddle", dx < 0 ? -1 : 1);
        plan();
      }
    },
    { signal },
  );
  let startX = 0,
    startY = 0,
    ox = 0,
    oy = 0,
    previous = 0;
  canvas.addEventListener(
    "pointerdown",
    (e) => {
      if (e.button !== 0 || working) return;
      testUntil = 0;
      setNotice("");
      show.stop(false);
      shaken = 0;
      next = 0;
      detector.reset(e.screenX, e.screenY, performance.now());
      pressed = true;
      lastTouch = Date.now();
      woke = sleeping;
      sleeping = false;
      clearTimeout(schedule);
      cancelAnimationFrame(frame);
      stage.faceFront();
      startX = previous = e.screenX;
      startY = e.screenY;
      ox = x;
      oy = y;
      holding = falling || y < floor - 1;
      if (holding) stage.carry(0);
      falling = false;
    },
    { signal },
  );
  canvas.addEventListener(
    "pointermove",
    (e) => {
      if (!canvas.hasPointerCapture(e.pointerId) || !(e.buttons & 1)) return;
      const dx = e.screenX - startX,
        dy = e.screenY - startY;
      if (!holding && Math.hypot(dx, dy) < 5) return;
      holding = true;
      stage.carry(e.screenX - previous);
      if (detector.move(e.screenX, e.screenY, performance.now())) shake();
      previous = e.screenX;
      x = clamp(ox + dx * dpi, left, right);
      y = clamp(oy + dy * dpi, top, floor);
      void move();
    },
    { signal },
  );
  canvas.addEventListener(
    "lostpointercapture",
    () => {
      pressed = false;
      if (holding) drop();
      else plan();
    },
    { signal },
  );
  canvas.addEventListener(
    "pointerup",
    (e) => {
      if (holding || working || woke || e.button !== 0) return;
      if (touches.poke(performance.now())) {
        stage.perform("pout", e.offsetX < canvas.clientWidth / 2 ? -1 : 1, () =>
          sound("pet"),
        );
        hoverUntil = Date.now() + 3200;
      } else stage.react(() => sound("pet"));
    },
    { signal },
  );
  window.addEventListener(
    "keydown",
    (e) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const key = e.key.toLowerCase();
      if (key === "f") {
        toggleTimer();
        return;
      }
      if (blocked()) return;
      lastTouch = Date.now();
      if (key === "z") {
        if (sleeping) wake();
        else nap();
        return;
      }
      if (sleeping) return;
      if (key === "e") {
        stage.nextExpression();
        plan();
      }
      if (key === "w") {
        show.stop();
        run("walk");
      }
      if (key === "p") {
        const choice = pick(lastPlay, true, stage.hasTail());
        lastPlay = choice;
        show.stop();
        history.remember(choice);
        run(choice);
      }
    },
    { signal },
  );
  // Sample only coordinates, locally. Never store cursor history.
  let busy = false;
  const watch = setInterval(async () => {
    if (busy || working || sleeping || document.hidden) return;
    busy = true;
    try {
      const cursor = preview?.cursor ?? (await cursorPosition());
      if (!signal.aborted && !working) {
        cursorX = cursor.x;
        stage.look(
          clamp((cursor.x - x - size.width / 2) / size.width, -1, 1),
          clamp((cursor.y - y - size.height / 2) / size.height, -1, 1),
        );
      }
    } finally {
      busy = false;
    }
  }, 80);
  signal.addEventListener("abort", () => {
    show.stop(false);
    context.focus = false;
    prompt("");
    clearInterval(watch);
    clearInterval(tick);
    if (start !== null || prefs.locked) {
      working = false;
      void quiet(false);
      setTimer(null);
    }
    clearTimeout(schedule);
    cancelAnimationFrame(frame);
    stage.faceFront();
  });
  void move();
  if (!preview && prefs.monitor !== undefined && canvas.clientWidth)
    void relocate();
  if (audition.next) {
    const id = audition.next;
    audition.next = "";
    const tryPlay = (tries: number) => {
      if (signal.aborted) return;
      if (tries > 0 && (!available(stage, id) || sensitive())) {
        window.setTimeout(() => tryPlay(tries - 1), 120);
        return;
      }
      if (!blocked() && available(stage, id)) perform(id);
      else plan();
    };
    window.setTimeout(() => tryPlay(40), 360);
  } else plan();
}
