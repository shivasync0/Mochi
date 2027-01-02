import { bounds, destination } from "./screens.ts";
import { minute, pick, session, touch, type Activity } from "./routine.ts";
import { sound } from "../generated/engine/sounds.ts";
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
  signal: AbortSignal,
  setTimer: (s: ReturnType<typeof session>) => void,
  prefs = { parked: false, locked: false, monitor: "" },
) {
  const win = getCurrentWindow();
  const [monitor, size, pos] = await Promise.all([
    currentMonitor(),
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
  let last = "",
    lastPlay = "",
    sleeping = false,
    pressed = false;
  let lastTouch = Date.now(),
    nextPlay = lastTouch + 60000 + Math.random() * 90000;
  let cursorX = x,
    hoverUntil = 0;
  let start: number | null = null,
    working = false,
    dozeAt = 0;
  const touches = touch();
  const idleDelay = () =>
    (12000 + Math.random() * 15000) * (1 - 0.29 * (stage.attention?.() ?? 0));
  const blocked = () =>
    working || holding || falling || pressed || signal.aborted;
  function plan(delay = idleDelay()) {
    clearTimeout(schedule);
    if (blocked() || sleeping) return;
    schedule = window.setTimeout(() => {
      if (blocked()) return;
      if (start === null && Date.now() - lastTouch > 5 * minute) {
        nap();
        return;
      }
      const special = Date.now() >= nextPlay;
      const seeking =
        !special &&
        last !== "survey" &&
        Math.random() < (stage.attention?.() ?? 0) * 0.64;
      const choice = seeking
        ? "survey"
        : pick(special ? lastPlay : last, special, stage.hasTail());
      if (special) {
        nextPlay = Date.now() + 90000 + Math.random() * 150000;
        lastPlay = choice;
      }
      run(
        prefs.parked && ["walk", "chase", "peek", "dizzy"].includes(choice)
          ? last === "sniff"
            ? "survey"
            : "sniff"
          : choice,
      );
    }, delay);
  }
  function nap() {
    clearTimeout(schedule);
    sleeping = true;
    stage.faceFront();
    stage.play("sleep");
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
    last = activity;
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
        plan();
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
      plan();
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
    working = false;
    setTimer(null);
    void quiet(false);
    wake();
  }
  function timerTick() {
    if (start === null) return;
    const now = Date.now();
    const state = session(start, now);
    if (!state) {
      cancelSession();
      return;
    }
    setTimer(state);
    if (working && !state.working) {
      working = false;
      void quiet(false);
      stage.perform("dance", 1, () => sound("finish"));
      lastTouch = now;
      plan();
    } else if (working && now >= dozeAt) {
      stage.perform("doze");
      dozeAt = Infinity;
    }
  }
  function toggleTimer() {
    if (start !== null) {
      cancelSession();
      return;
    }
    if (blocked()) return;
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
      if (id === "screens" || id.startsWith("screen-")) void relocate();
      if (id === "focus") toggleTimer();
      if (id === "resume" && !blocked()) {
        // A bookmark is consumed only once a new session actually starts.
        if (start !== null) cancelSession();
        toggleTimer();
        if (working) e.preventDefault();
      }
      if (id === "lock") void quiet(working);
      if (id === "park" && !blocked() && !sleeping) {
        stage.faceFront();
        plan();
      }
    },
    { signal },
  );
  if (prefs.locked) void quiet(false);
  const tick = window.setInterval(timerTick, 500);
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
        plan();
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
      holding = falling;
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
      if (key === "w") run("walk");
      if (key === "p") {
        const choice = pick(lastPlay, true, stage.hasTail());
        lastPlay = choice;
        nextPlay = Date.now() + 90000 + Math.random() * 150000;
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
      const cursor = await cursorPosition();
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
  if (prefs.monitor !== undefined && canvas.clientWidth) void relocate();
  plan();
}
