import { extraFaces, signatures } from "./living.ts";
import type { Mood } from "../generated/engine/face";
import type { mountScene } from "../generated/engine/renderer";
import { context, scenery, sensitive, sound } from "./presence.ts";

export type Stage = ReturnType<typeof mountScene>;
const faceClip: Record<string, string> = {
  Giggling: "giggle",
  Shy: "shy",
  Dizzy: "wobble",
  Amazed: "amazed",
  Sulky: "sulky",
  Proud: "proud",
  Mischievous: "mischievous",
};
const props = new Set<string>([...signatures, "juggle", "catch_leaf"]);
export function available(stage: Stage | null, id: string) {
  if (
    [
      "sneeze",
      "dance",
      "chase",
      "peek",
      "walk",
      "sniff",
      "survey",
      "reminder",
      "sleep",
    ].includes(id)
  )
    return true;
  if (id === "dizzy") return stage?.hasTail() ?? false;
  if (id === "shake")
    return !!stage?.clipDuration("flail") && !!stage?.clipDuration("wobble");
  return !!stage?.clipDuration?.(faceClip[id] || id);
}
export const moving = new Set([
  "walk",
  "chase",
  "peek",
  "dizzy",
  "climb",
  "perch",
  "balloon_leaf",
]);
type Position = {
  x: number;
  y: number;
  left: number;
  right: number;
  floor: number;
  top: number;
  dpi: number;
  width: number;
  height: number;
};
const smooth = (t: number) => {
  t = Math.max(0, Math.min(1, t));
  return t * t * (3 - 2 * t);
};
export function edgePosition(p: Position) {
  const e = context.edge;
  if (!e) return;
  const [a, b, c] = e,
    y = b - p.height * 0.77;
  const min = Math.max(p.left, a),
    max = Math.min(p.right, c - p.width);
  if (y < p.top || y >= p.floor || min > max) return;
  return { x: min + 0.68 * (max - min), y };
}

export function acts(
  stage: Stage,
  position: () => Position,
  move: (x: number, y: number) => void,
  signal: AbortSignal,
) {
  let frame = 0,
    active = "",
    scene = false,
    original: Position | undefined;
  const timers = new Set<number>();
  let began = 0;
  let paused: { id: string; offset: number } | undefined;
  function pause() {
    if (props.has(active) || moving.has(active)) {
      const offset = (performance.now() - began) / 1000;
      if (offset < stage.clipDuration(active) - 0.35)
        paused = { id: active, offset };
    }
    stop();
  }
  function resume(allowed: (id: string) => boolean) {
    const saved = paused;
    paused = undefined;
    return saved && allowed(saved.id) && start(saved.id, saved.offset);
  }
  function after(ms: number, fn: () => void) {
    const id = window.setTimeout(() => {
      timers.delete(id);
      if (!signal.aborted && !sensitive() && !context.focus) fn();
    }, ms);
    timers.add(id);
  }
  function clearScene() {
    if (scene) scenery(null);
    scene = false;
  }
  function stop(home = true, keepBubble = false) {
    cancelAnimationFrame(frame);
    for (const timeout of timers) clearTimeout(timeout);
    timers.clear();
    if (!keepBubble) clearScene();
    if (original && home) move(original.x, original.floor);
    if (active) stage.faceFront();
    active = "";
    original = undefined;
  }
  function show(kind: string, text?: string, level?: number) {
    const p = position();
    scene = true;
    scenery({
      kind,
      text,
      level,
      start: Date.now() - (text ? 0 : performance.now() - began),
      h: Math.round(p.height / p.dpi),
      height: Math.round(p.height / p.dpi / 1.41),
    });
  }
  function start(id: string, offset = 0, keepBubble = false) {
    if (!available(stage, id) || sensitive() || context.focus) return false;
    const p = position();
    const edge = id === "perch" ? edgePosition(p) : undefined;
    if (id === "perch" && !edge) return false;
    stop(true, keepBubble);
    const clip = faceClip[id] || id;
    const mood = extraFaces.find((m) => m === id);
    const seconds = stage.clipDuration(clip);
    if (!seconds) return false;
    active = id;
    began = performance.now() - offset * 1000;
    if (id === "happy" || id === "jump") stage.play(id);
    else stage.clip(clip, mood, offset);
    if (props.has(id)) show(id);
    function emotion(t: number, expression: Mood) {
      if (t <= offset) stage.previewExpression(expression);
      else
        after((t - offset) * 1000, () => stage.previewExpression(expression));
    }
    if (id === "pillow_fort") {
      emotion(0.3, "Curious");
      emotion(3.8, "Amazed");
      emotion(5.5, "Giggling");
      if (offset < 4.22) after(4220 - offset * 1000, () => sound("boing"));
    }
    if (id === "chai_stall") {
      emotion(0.2, "Happy");
      emotion(4.5, "Surprised");
      emotion(5.8, "Proud");
      if (offset < 5.3) after(5300 - offset * 1000, () => sound("jingle"));
    }
    if (id === "balloon_leaf") {
      emotion(0.5, "Curious");
      emotion(3.14, "Amazed");
      emotion(5, "Happy");
      if (offset < 3.25) after(3250 - offset * 1000, () => sound("boing"));
    }
    if (id === "Giggling") sound("squeak");
    if (id === "climb") {
      emotion(4.84, "Surprised");
      emotion(5.64, "Proud");
    }
    if (id === "perch" || id === "climb" || id === "balloon_leaf") {
      original = p;
      // Only the transparent margins may cross a work-area edge.
      const inset = id === "climb" ? p.width * 0.13 : 0;
      const top = id === "climb" ? p.top - p.height * 0.16 : p.top;
      const side =
        p.x - p.left < p.right - p.x ? p.left - inset : p.right + inset;
      function place(now: number) {
        const t = (now - began) / 1000;
        if (signal.aborted || sensitive() || context.focus) {
          stop();
          return;
        }
        let x = p.x,
          y = p.floor;
        const height = p.floor - top;
        if (id === "climb") {
          const edgeIn = smooth(t / 0.85) * (1 - smooth((t - 6.15) / 0.85));
          x += (side - x) * edgeIn;
          y -= height * (smooth((t - 0.72) / 3.44) - smooth((t - 5.94) / 0.95));
          y +=
            Math.min(height * 0.35, 120 * p.dpi) *
            smooth((t - 4.8) / 0.38) *
            (1 - smooth((t - 5.25) / 0.54));
        } else if (edge) {
          const target = edgePosition(position());
          if (!target) {
            stop();
            return;
          }
          const a = smooth(t / 0.94) * (1 - smooth((t - 5) / 1));
          x += (target.x - x) * a;
          y += (target.y - y) * a;
          y -= Math.sin(Math.PI * a) * 36 * p.dpi;
        } else {
          const rise = smooth((t - 0.72) / 2.55),
            fall = smooth((t - 3.37) / 3.52);
          const headroom = Math.max(0, height - p.height * 0.56);
          y -= Math.min(height * 0.74, headroom) * (rise - fall);
          x +=
            Math.sin(t * 2.4) *
            Math.min(54 * p.dpi, height * 0.1) *
            (rise - fall);
        }
        move(
          Math.min(p.right + inset, Math.max(p.left - inset, x)),
          Math.max(top, Math.min(p.floor, y)),
        );
        if (t < seconds) frame = requestAnimationFrame(place);
      }
      frame = requestAnimationFrame(place);
    }
    after((seconds - offset) * 1000, () => stop());
    return true;
  }
  return {
    start,
    clearScene,
    pause,
    resume,
    stop,
    show,
    after,
    get active() {
      return active;
    },
    get scene() {
      return scene;
    },
  };
}
