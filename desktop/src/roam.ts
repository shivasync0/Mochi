import {
  currentMonitor,
  cursorPosition,
  getCurrentWindow,
} from "@tauri-apps/api/window";
import { PhysicalPosition } from "@tauri-apps/api/dpi";
import type { mountScene } from "../generated/engine/renderer";

type Player = ReturnType<typeof mountScene>;
// Window coordinates are physical pixels. The animation clock advances in CSS pixels.
export async function roam(
  canvas: HTMLCanvasElement,
  stage: Player,
  speed: number,
  signal: AbortSignal,
) {
  const win = getCurrentWindow();
  const [monitor, size, pos] = await Promise.all([
    currentMonitor(),
    win.outerSize(),
    win.outerPosition(),
  ]);
  if (!monitor || signal.aborted) return;
  const { workArea, scaleFactor: dpi } = monitor;
  const left = workArea.position.x,
    top = workArea.position.y;
  const right = Math.max(left, left + workArea.size.width - size.width);
  const floor = Math.max(
    top,
    top + workArea.size.height - size.height + Math.round(size.height * 0.087),
  );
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
  function plan() {
    clearTimeout(schedule);
    schedule = window.setTimeout(walk, 12000 + Math.random() * 12000);
  }
  function walk() {
    if (holding || falling || signal.aborted) return;
    const direction = x < (left + right) / 2 ? 1 : -1;
    let distance = (130 + Math.random() * 160) * dpi;
    stage.walk(direction, speed, (dx) => {
      x = clamp(x + dx * dpi, left, right);
      distance -= Math.abs(dx * dpi);
      void move();
      if (distance <= 0 || x === left || x === right) {
        stage.faceFront();
        plan();
      }
    });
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
        stage.land();
        plan();
      }
    }
    frame = requestAnimationFrame(fall);
  }
  let startX = 0,
    startY = 0,
    ox = 0,
    oy = 0,
    previous = 0;
  canvas.addEventListener(
    "pointerdown",
    (e) => {
      if (e.button !== 0) return;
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
      if (holding) drop();
      else plan();
    },
    { signal },
  );
  window.addEventListener(
    "keydown",
    (e) => {
      if (e.key.toLowerCase() === "w" && !e.repeat && !e.ctrlKey && !e.altKey) {
        clearTimeout(schedule);
        walk();
      }
    },
    { signal },
  );
  // Sample only coordinates, locally. Never store cursor history.
  let busy = false;
  const watch = setInterval(async () => {
    if (busy || document.hidden) return;
    busy = true;
    try {
      const cursor = await cursorPosition();
      if (!signal.aborted)
        stage.look(
          clamp((cursor.x - x - size.width / 2) / size.width, -1, 1),
          clamp((cursor.y - y - size.height / 2) / size.height, -1, 1),
        );
    } finally {
      busy = false;
    }
  }, 80);
  signal.addEventListener("abort", () => {
    clearInterval(watch);
    clearTimeout(schedule);
    cancelAnimationFrame(frame);
    stage.faceFront();
  });
  void move();
  plan();
}
