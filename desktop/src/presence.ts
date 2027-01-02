import { invoke, isTauri } from "@tauri-apps/api/core";
import type { Edge } from "./flight.ts";
import { options, type Options } from "./living.ts";
import { awareness, permissions, type Signals } from "./awareness.ts";

const key = "mochi.life.1";
function read() {
  try {
    return options(JSON.parse(localStorage.getItem(key) || "{}") ?? {});
  } catch {
    return options();
  }
}
export const settings = read();
export const context = {
  idle_ms: 0,
  quiet: isTauri(),
  edge: null as Edge | null,
  hidden: false,
  focus: false,
  call: false,
  away: false,
};
export const sensitive = () =>
  settings.sharing ||
  context.quiet ||
  context.hidden ||
  context.call ||
  context.away;
export function save(change: Partial<Options>) {
  Object.assign(settings, options({ ...settings, ...change }));
  try {
    localStorage.setItem(key, JSON.stringify(settings));
  } catch {}
  if (audio) audio.volume = settings.volume / 100;
  notify();
}
export function notify() {
  if (settings.muted || sensitive() || context.focus) silence();
  window.dispatchEvent(new Event("mochi-presence"));
}
export function watchContext() {
  if (!isTauri()) return;
  let disposed = false,
    revision = 0,
    pending = false;
  const sample = async () => {
    if (pending) return;
    pending = true;
    const token = revision;
    try {
      const { signals, ...value } = await invoke<
        Pick<typeof context, "quiet" | "idle_ms" | "edge"> & {
          signals: Signals;
        }
      >("work_context", permissions(awareness));
      if (!disposed && token === revision) {
        Object.assign(context, value, {
          call: signals.background === "calls" || signals.current === "calls",
        });
        notify();
        window.dispatchEvent(
          new CustomEvent("mochi-sample", { detail: signals }),
        );
      }
    } catch {
      if (!disposed) {
        context.quiet = true;
        notify();
      }
    } finally {
      pending = false;
    }
  };
  let timer = 0;
  const restart = () => {
    revision++;
    clearInterval(timer);
    void sample();
    timer = window.setInterval(
      sample,
      permissions(awareness).apps ? 350 : 1000,
    );
  };
  restart();
  window.addEventListener("mochi-awareness", restart);
  return () => {
    disposed = true;
    clearInterval(timer);
    window.removeEventListener("mochi-awareness", restart);
    silence();
  };
}
let audio: HTMLAudioElement | undefined,
  last = -Infinity;
export function silence() {
  audio?.pause();
  audio = undefined;
}
type Cue =
  "start" | "select" | "finish" | "pet" | "squeak" | "boing" | "jingle";
export function sound(cue: Cue) {
  const now = performance.now();
  if (
    context.focus ||
    sensitive() ||
    settings.muted ||
    !settings.volume ||
    now - last < 5000
  )
    return;
  const clip =
    cue === "finish"
      ? "jingle"
      : cue === "pet" || cue === "select" || cue === "start"
        ? "squeak"
        : cue;
  last = now;
  silence();
  audio = new Audio("/effects/" + clip + ".wav");
  audio.volume = settings.volume / 100;
  void audio.play().catch(() => {});
}

export type Scene = {
  kind: string;
  direction?: number;
  text?: string;
  start: number;
  h: number;
  height: number;
  level?: number;
};
let pendingScene = Promise.resolve();
export function scenery(scene: Scene | null) {
  if (!isTauri()) {
    if (typeof window !== "undefined" && window.dispatchEvent)
      window.dispatchEvent(new CustomEvent("preview-scene", { detail: scene }));
    return;
  }
  pendingScene = pendingScene
    .then(() => invoke<void>("scenery", { scene }))
    .catch(console.error);
}
export const audition = { next: "" };
